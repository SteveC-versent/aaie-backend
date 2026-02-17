import { Request, Response } from 'express';
import mongoose from 'mongoose';
import SubmissionV2 from '../../models/v2/Submission.js';
import AssignmentV2 from '../../models/v2/Assignment.js';
import logger from '../../utils/logger.js';
import { evaluateSubmissionV2 } from '../../services/pipeline-adapter-v2.js';
import { SubmissionCreateDTO } from '../../types/dto/v2/submission.js';
import type { AssignmentResponseV2DTO, AssignmentLean } from '../../types/dto/v2/assignment.js';
import { SubmissionStatusUpdateDTO } from '../../types/dto/v2/submission.js';

/**
 * A. API VERSION 2 - Ownership and access control notes:
 * 1. Fetching and listing submissions:
 * Submissions are currently available to educator/admin roles as no plan to have students access the portal.
 * Assignments have an owner_id field indicating the educator who owns them.
 * Educators may only access submissions for assignments they own. Admins have unrestricted access.
 * On success, returns the submission document.
 * 2. Getting submission pipeline status:
 * Same ownership and access control as above.
 * On success, returns the submission ID and its pipeline status.
 * 3. Creating a submission:
 * Only educators and admins may create submissions (students are not supported in v2).
 * Educators may only create submissions for assignments they own.
 * On success, returns the created submission ID and pipeline result.
 * 4. Updating submission status and educator notes:
 * Same ownership and access control as above.
 * On success, returns the updated submission document.
 * 5. Delete submission:
 * Hard delete of a submission requires similar ownership and access control as listing a submission.
 * On success, returns a success message.
 * B. API VERSION 2 - Error handling:
 * - If assignments are not found or not owned by the educator, a 404 is returned to avoid information leakage.
 * - If the submission is not found, a 404 is also returned.
 * - If the user is not authorized, a 401 or 403 is returned as appropriate.
 * - If an error occurs, a 500 is returned.
 */

/** GET /submissions
 * List all submissions filtered by assignment if provided.
 * Return array of submissions with enriched assignment details (similar to v1). */
function asRecord(x: unknown): Record<string, unknown> {
  return (typeof x === 'object' && x !== null) ? x as Record<string, unknown> : {};
}

export const listSubmissions = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = (req as unknown as { user?: { userId?: string; role?: string } }).user;
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const assignmentFilter = (req.query.assignment as string) || undefined;

    if (assignmentFilter && !mongoose.Types.ObjectId.isValid(assignmentFilter)) {
      res.status(400).json({ error: 'Invalid assignment ID' });
      return;
    }

    let queryFilter: Record<string, unknown> = {};

    if (authUser.role !== 'admin') {
      const userAssignments = await AssignmentV2.find({ owner_id: authUser.userId }).select('_id').lean();
      const assignmentIds = (userAssignments as Array<{ _id: mongoose.Types.ObjectId }>).map(a => a._id);

      if (assignmentFilter) {
        const owns = assignmentIds.some(aid => String(aid) === assignmentFilter);
        if (!owns) {
          res.status(404).json({ error: 'Assignment not found or access denied' });
          return;
        }
        queryFilter = { assignment_id: assignmentFilter };
      } else {
        queryFilter = { assignment_id: { $in: assignmentIds } };
      }
    } else {
      if (assignmentFilter) {
        const exists = await AssignmentV2.findById(assignmentFilter).lean();
        if (!exists) {
          res.status(404).json({ error: 'Assignment not found' });
          return;
        }
        queryFilter = { assignment_id: assignmentFilter };
      }
    }

    const submissions = await SubmissionV2.find(queryFilter).sort({ created_at: -1 }).populate('assignment_id', 'title unit_code').lean();

    const result = (submissions as Array<Record<string, unknown>>).map((submissionObj) => {
      const assignmentRec = asRecord(submissionObj.assignment_id);
      const assignmentId = assignmentRec._id ?? submissionObj.assignment_id;
      return {
        ...submissionObj,
        id: submissionObj._id,
        assignment_id: assignmentId ? String(assignmentId) : assignmentId,
        assignment: Object.keys(assignmentRec).length > 0 ? { title: String(assignmentRec.title ?? ''), unit_code: String(assignmentRec.unit_code ?? '') } : undefined,
        evaluation: (submissionObj as Record<string, unknown>).evaluation ?? null,
        rc_profile: (submissionObj as Record<string, unknown>).rc_profile ?? null,
      };
    });

    res.status(200).json(result);
  } catch (error) {
    logger.error('listSubmissions error:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
};

/**
 * POST /assignments/:id/submit
 * Create a Submission for an Assignment and invoke the v2 evaluation pipeline.
 */
export const submit = async (req: Request, res: Response): Promise<void> => {
  try {
    const assignmentId = req.params.id;
    // Validate request body
    const body = (req as Request & { validatedBody?: SubmissionCreateDTO }).validatedBody;
    const { student_id, student_name, final_submission, chat_log } = body ?? ({} as SubmissionCreateDTO);

    // 1. Fetch Assignment Context (Snapshot Pattern)
    const assignment = await AssignmentV2.findById(assignmentId).lean();
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    // Enforce strict V2 rule: assignment must include rubric
    if (!assignment.rubric) {
      res.status(422).json({
        error: 'Submission failed: corresponding assignment requires a rubric for V2 evaluation',
        details: { assignment_id: assignmentId }
      });
      return;
    }

    // 2. Auth & Ownership Checks
    const authUser = (req as unknown as { user?: { userId: string; role: string } }).user;
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (authUser.role !== 'admin' && authUser.role !== 'educator') {
      res.status(403).json({ error: 'Forbidden: only educators or admins may submit' });
      return;
    }

    if (authUser.role === 'educator') {
      const isOwner = String((assignment as { owner_id?: unknown }).owner_id) === authUser.userId;
      if (!isOwner) {
        res.status(403).json({ error: 'Forbidden: educators may only submit to their own assignments' });
        return;
      }
    }

    // 3. Persist Initial Submission
    const submissionDoc = await SubmissionV2.create({
      assignment_id: assignment._id,
      student_id,
      student_name: student_name ?? undefined,
      final_submission: final_submission ?? '',
      status: 'submitted',
      chat_log: chat_log ?? undefined
    });

    // Tag STUD_MODE metadata if applicable
    if (res.locals?.studMode) {
      submissionDoc.set('metadata', { stud_mode: true });
      await submissionDoc.save();
    }

    // 4. Trigger LLM Pipeline (Blocking Orchestration)
    const opts = { 
      studMode: Boolean(res.locals.studMode), 
      stubs: res.locals.stubs ?? null 
    };

    // Define a type for assignment criteria and assignment
    type PerformanceDescriptors = {
      excellent?: string;
      good?: string;
      average?: string;
      needs_improvement?: string;
      poor?: string;
    };

    type AssignmentCriterion = {
      description?: string;
      criterion_id: string;
      name?: string;
      weight?: number;
      performance_descriptors?: PerformanceDescriptors;
    };

    // type AssignmentRubric = {
    //   rubric_id: string;
    //   criteria: AssignmentCriterion[];
    // };

    // type AssignmentLean = {
    //   _id?: mongoose.Types.ObjectId | string;
    //   id?: string;
    //   created_at?: Date | string;
    //   description?: string;
    //   title?: string;
    //   unit_code?: string;
    //   due_at?: string;
    //   domain?: string;
    //   rubric?: AssignmentRubric;
    // };

    // map assignment to the pipeline shape (convert Date -> string and ensure performance_descriptors keys)
    const assignmentTyped = assignment as AssignmentLean;
    const pipelineAssignment = {
      id: String(assignmentTyped.id ?? assignmentTyped._id ?? ''),
      created_at: assignmentTyped.created_at instanceof Date
        ? assignmentTyped.created_at.toISOString()
        : String(assignmentTyped.created_at ?? ''),
      description: assignmentTyped.description ?? '',
      title: assignmentTyped.title ?? '',
      unit_code: assignmentTyped.unit_code ?? '',
      due_at: assignmentTyped.due_at ?? '',
      domain: assignmentTyped.domain ?? '',
      rubric: assignmentTyped.rubric
        ? {
            rubric_id: assignmentTyped.rubric.rubric_id,
            criteria: (assignmentTyped.rubric.criteria ?? []).map((c: AssignmentCriterion) => ({
              description: c.description ?? '',
              criterion_id: c.criterion_id,
              name: c.name ?? '',
              weight: c.weight ?? 0,
              performance_descriptors: {
                excellent: String((c.performance_descriptors ?? {}).excellent ?? ''),
                good: String((c.performance_descriptors ?? {}).good ?? ''),
                average: String((c.performance_descriptors ?? {}).average ?? ''),
                needs_improvement: String((c.performance_descriptors ?? {}).needs_improvement ?? ''),
                poor: String((c.performance_descriptors ?? {}).poor ?? '')
              }
            }))
          }
        : undefined
    } as AssignmentResponseV2DTO;

    let llmResponse;
    try {
      llmResponse = await evaluateSubmissionV2(pipelineAssignment, submissionDoc, opts);
      
      // PERSIST RESULTS: Save results and status back to MongoDB
      submissionDoc.evaluation = llmResponse.evaluation ?? undefined;
      submissionDoc.rc_profile = llmResponse.rc_profile;
      submissionDoc.pipeline_status = llmResponse.status; // 'success' or 'partial_success'
      await submissionDoc.save();

    } catch (err: unknown) {
      logger.error('submissions-controller: pipeline execution failed', String(err));
      
      // Update DB to reflect failure
      submissionDoc.pipeline_status = 'failed';
      await submissionDoc.save();

      // Return 201 because the submission was saved, even if analysis failed
      res.status(201).json({ 
        submission_id: submissionDoc._id, 
        pipeline_status: 'failed',
        error: 'LLM Analysis failed' 
      });
      return;
    }

    // 5. Success Response: Aggregate result
    res.status(201).json({ 
      id: submissionDoc._id,
      student_id: submissionDoc.student_id,
      student_name: submissionDoc.student_name,
      submitted_at: submissionDoc.created_at, // Use created_at as submitted_at
      assignment_id: assignment._id,
      assignment_title: assignmentTyped.title, 
      assignment_unit: assignmentTyped.unit_code,
      status: submissionDoc.status,
      final_submission: submissionDoc.final_submission,
      chat_log: submissionDoc.chat_log,
      evaluation: submissionDoc.evaluation,
      rc_profile: submissionDoc.rc_profile,
      pipeline_status: submissionDoc.pipeline_status,
      updated_at: submissionDoc.updated_at
    });

  } catch (error) {
    logger.error('v2 submit handler error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * LoadSubmission Helper: Validate auth, load submission and assignment, and enforce ownership.
 * Returns { submission, assignment, authUser } on success, or sends an HTTP response and returns null on failure.*/
async function authorizeAndLoadSubmission(
  req: Request,
  res: Response,
  opts?: { requireOwnership?: boolean; hideAccessDeniedAsNotFound?: boolean }
): Promise<{ submission: Record<string, unknown>; assignment: Record<string, unknown>; authUser: { userId: string; role: string } } | null> {
  const { requireOwnership = true, hideAccessDeniedAsNotFound = true } = opts || {};

  const authUser = (req as unknown as { user?: { userId: string; role: string } }).user;
  if (!authUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }

  if (!mongoose.Types.ObjectId.isValid(req.params.submissionId)) {
    res.status(400).json({ error: 'Invalid submission ID' });
    return null;
  }

  if (authUser.role !== 'admin' && authUser.role !== 'educator') {
    res.status(403).json({ error: 'Forbidden' });
    return null;
  }

  const submissionId = req.params.submissionId;
  const submission = await SubmissionV2.findById(submissionId).lean();
  if (!submission) {
    res.status(404).json({ error: 'Submission not found' });
    return null;
  }

  const assignment = await AssignmentV2.findById((submission as Record<string, unknown>).assignment_id).lean();
  if (!assignment) {
    res.status(404).json({ error: 'Assignment not found for submission' });
    return null;
  }

  if (requireOwnership && authUser.role !== 'admin') {
    const ownerVal = (assignment as unknown as { owner_id?: unknown }).owner_id;
    const isOwner = ownerVal ? String(ownerVal) === authUser.userId : false;
    if (!isOwner) {
      if (hideAccessDeniedAsNotFound) {
        res.status(404).json({ error: 'Submission not found or access denied' });
      } else {
        res.status(403).json({ error: 'Forbidden' });
      }
      return null;
    }
  }

  return { submission: submission as Record<string, unknown>, assignment: assignment as Record<string, unknown>, authUser };
}

/** GET /submissions/:submissionId
 * Fetch a submission by ID. */
export const getSubmission = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await authorizeAndLoadSubmission(req, res);
    if (!result) return; 

    const { submission, assignment } = result;

    // Construct the SubmissionV2Response aggregate shape
    const response = {
      ...submission,
      id: submission._id,
      submitted_at: submission.created_at, // Map to contract name
      assignment_title: assignment.title,   // Flatten enriched field
      assignment_unit: assignment.unit_code // Flatten enriched field
    };

    res.status(200).json(response);
  } catch (err) {
    logger.error('getSubmission error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/** GET /submissions/:submissionId/status
 * Retrieve pipeline execution status for a submission. */
export const getSubmissionStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await authorizeAndLoadSubmission(req, res, { requireOwnership: true, hideAccessDeniedAsNotFound: true });
    if (!result) return;

    res.status(200).json({ submission_id: result.submission._id, pipeline_status: (result.submission as Record<string, unknown>).pipeline_status ?? null });
  } catch (err) {
    logger.error('getSubmissionStatus error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/** PATCH /submissions/:submissionId/status
 * Update submission status and optional educator notes.*/
export const updateSubmissionStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const authResult = await authorizeAndLoadSubmission(req, res, { requireOwnership: true, hideAccessDeniedAsNotFound: false });
    if (!authResult) return; // helper already sent response in failure cases

    const body = (req as Request & { validatedBody?: SubmissionStatusUpdateDTO }).validatedBody;
    const submission = await SubmissionV2.findById(authResult.submission._id);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    // Apply updates
    if (body) {
      submission.status = body.status;
      if (body.educator_notes !== undefined) submission.set('educator_notes', body.educator_notes as unknown);
      submission.updated_at = new Date();
      try {
        if ((res.locals && res.locals.studMode)) {
          submission.set('metadata', { stud_mode: true });
        }
      } catch (err) {
        logger.warn('submissions-controller:updateSubmissionStatus failed to set stud_mode metadata', String(err));
      }
      await submission.save();
    }

    const assignmentTyped = authResult.assignment as unknown as { title: string; unit_code: string };

    // Construct response to match SubmissionV2Response aggregate
    const response = {
      ...submission.toObject(),
      id: submission._id,
      submitted_at: submission.created_at, 
      assignment_title: assignmentTyped.title, 
      assignment_unit: assignmentTyped.unit_code 
    };

    res.status(200).json({ success: true, submission: response });
  } catch (err) {
    logger.error('updateSubmissionStatus error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/* DELETE /submissions/:submissionId
 * Hard delete a submission by ID. */
export const deleteSubmission = async (req: Request, res: Response): Promise<void> => {
  try {
    const authResult = await authorizeAndLoadSubmission(req, res, { requireOwnership: true, hideAccessDeniedAsNotFound: false });
    if (!authResult) return; // helper already sent response in failure cases 
    const submissionId = req.params.submissionId;

    const deletionResult = await SubmissionV2.deleteOne({ _id: submissionId });
    if (deletionResult.deletedCount === 1) {
      res.status(200).json({ success: true, message: 'Submission deleted successfully' });
    } else {
      res.status(500).json({ error: 'Failed to delete submission' });
    } 
  } catch (err) {
    logger.error('deleteSubmission error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export default { submit, getSubmission, listSubmissions, getSubmissionStatus, updateSubmissionStatus, deleteSubmission };