import { Request, Response } from 'express';
import AssignmentV2 from '../../models/v2/Assignment.js';
import SubmissionV2 from '../../models/v2/Submission.js';
import { evaluateSubmissionV2 } from '../../services/pipeline-adapter-v2.js';
import logger from '../../utils/logger.js';
import { AssignmentCreateDTO } from '../../types/dto/v2/assignment.js';

/**
 * POST /assignments/:id/submit
 * Minimal v2 submit handler that creates a Submission and calls the LLM pipeline.
 * It maps `description` -> `assignment_description` for the external LLM pipeline.
 */
export const submit = async (req: Request, res: Response): Promise<void> => {
  try {
    const assignmentId = req.params.id;
    const { student_name, final_submission, chat_log } = req.body;

    const assignment = await AssignmentV2.findById(assignmentId).lean();
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    // Enforce strict V2 rule: assignment must include rubric before accepting submissions
    if (!assignment.rubric) {
      res.status(422).json({
        error: 'Submission failed: corresponding assignment requires a rubric for V2 evaluation',
        details: { assignment_id: assignmentId }
      });
      return;
    }

    // Auth + ownership: only educators or admins may submit; educators only for assignments they own
    const authUser = (req as unknown as { user?: { userId: string; role: string } }).user;
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (authUser.role !== 'admin' && authUser.role !== 'educator') {
      res.status(403).json({ error: 'Forbidden: only educators or admins may submit' });
      return;
    }

    // If educator, ensure they own this assignment
    if (authUser.role === 'educator') {
      const ownerVal = (assignment as unknown as { owner_id?: unknown }).owner_id;
      const isOwner = ownerVal ? String(ownerVal) === authUser.userId : false;
      if (!isOwner) {
        res.status(403).json({ error: 'Forbidden: educators may only submit to their own assignments' });
        return;
      }
    }

    // Use authenticated user as the submitting educator
    const resolvedStudentId = authUser.userId;

    // Persist submission minimally
    const submissionDoc = await SubmissionV2.create({
      assignment_id: assignment._id,
      student_id: resolvedStudentId,
      student_name: student_name ?? undefined,
      final_submission: final_submission ?? '',
      status: 'submitted',
      chat_log: chat_log ?? undefined
    });

    // Tag test submissions when running in STUD_MODE (development only)
    try {
      if (res.locals && res.locals.studMode) {
        submissionDoc.set('metadata', { stud_mode: true });
        await submissionDoc.save();
      }
    } catch (err) {
      // non-fatal: continue without blocking the flow
      logger.warn('assignments-controller: failed to tag stud_mode metadata', String(err));
    }

    // Build LLM request payload and map `description` -> `assignment_description`
      // Use pipeline adapter (handles STUD_MODE/stubs and rubric conversion)
      const opts = { studMode: Boolean(res.locals.studMode), stubs: res.locals.stubs ?? null };
      let llmResponse;
      try {
        llmResponse = await evaluateSubmissionV2(assignment, submissionDoc, opts);
    } catch (err: unknown) {
        logger.warn('assignments-controller: pipeline-adapter evaluateSubmissionV2 failed', String(err));
      // Return submission saved but pipeline failed
      res.status(201).json({ submission_id: submissionDoc._id, pipeline: 'failed' });
      return;
    }

      // Return combined response
      res.status(201).json({ submission_id: submissionDoc._id, pipeline: 'success', result: llmResponse });
  } catch (error) {
    logger.error('v2 submit handler error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export default { submit };

/**
 * GET /assignments
 * List assignments. Educators see only their own assignments; admins see all.
 */
export const listAssignments = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = (req as unknown as { user?: { userId: string; role: string } }).user;
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    let docs;
    if (authUser.role === 'admin') {
      docs = await AssignmentV2.find().lean();
    } else {
      docs = await AssignmentV2.find({ owner_id: authUser.userId }).lean();
    }

    // Normalize returned assignments: ensure `description` exists (map from `assignment_description` if present)
    const normalized = (docs as unknown as Record<string, unknown>[]).map(a => {
    const out = { ...(a as Record<string, unknown>) } as Record<string, unknown>;
    // Ensure `description` exists for frontend without removing `assignment_description`
    // (pipeline adapter needs `assignment_description`).
    if (!out.description && out.assignment_description) {
        out.description = String(out.assignment_description);
    }
    return out;
    });

    res.status(200).json(normalized); // return normalized array for frontend compatibility
  } catch (err) {
    logger.error('listAssignments error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET /assignments/:id
 * Read a single assignment. Educators only for their own assignments; admins may read any.
 */
export const getAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const assignmentId = req.params.id;
    const assignment = await AssignmentV2.findById(assignmentId).lean();
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    const authUser = (req as unknown as { user?: { userId: string; role: string } }).user;
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (authUser.role !== 'admin') {
      const ownerVal = (assignment as unknown as { owner_id?: unknown }).owner_id;
      const isOwner = ownerVal ? String(ownerVal) === authUser.userId : false;
      if (!isOwner) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }
    }

    // include v2 submissions for this assignment for full visibility
    try {
      const submissions = await SubmissionV2.find({ assignment_id: assignment._id }).lean();
      const assignmentWithSubs = { ...(assignment as Record<string, unknown>), submissions } as Record<string, unknown>;
      if (!assignmentWithSubs.description && assignmentWithSubs.assignment_description) {
        assignmentWithSubs.description = String(assignmentWithSubs.assignment_description);
        delete assignmentWithSubs.assignment_description;
      }
      res.status(200).json({ assignment: assignmentWithSubs });
      return;
    } catch (err) {
      logger.warn('getAssignment: failed to fetch v2 submissions', String(err));
    }

    const normalized = { ...(assignment as Record<string, unknown>) } as Record<string, unknown>;
    if (!normalized.description && normalized.assignment_description) {
      normalized.description = String(normalized.assignment_description);
      // keep assignment_description for pipeline use
    }
    res.status(200).json({ assignment: normalized });
  } catch (err) {
    logger.error('getAssignment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * POST /assignments (v2) - create assignment with strict rubric enforcement
 */
export const createAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const body = (req as Request & { validatedBody: AssignmentCreateDTO }).validatedBody;
    const authUser = (req as unknown as { user?: { userId: string } }).user;
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // Build assignment document compatible with existing Assignment model
    const doc = await AssignmentV2.create({
      title: body.title,
      unit_code: body.unit_code,
      description: body.description,
      due_at: new Date(body.due_at),
      domain: body.domain,
      rubric: {
        rubric_id: body.rubric.rubric_id,
        criteria: body.rubric.criteria.map(c => ({
          criterion_id: c.criterion_id,
          name: c.name,
          description: c.description,
          weight: c.weight,
          performance_descriptors: c.performance_descriptors
        }))
      },
      // record the creating user as owner
      owner_id: authUser.userId,
      isPublished: true
    });

    // If running in STUD_MODE (development), tag the assignment for easy cleanup/identification
    try {
      if (res.locals && res.locals.studMode) {
        doc.set('metadata', { stud_mode: true });
        await doc.save();
      }
    } catch (err) {
      logger.warn('createAssignment: failed to set stud_mode metadata', String(err));
    }

    res.status(201).json({ success: true, assignment: doc });
  } catch (error) {
    logger.error('v2 createAssignment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
