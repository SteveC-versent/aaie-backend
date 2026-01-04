import { Request, Response } from 'express';
import Assignment from '../../models/v1/Assignment.js';
import Submission from '../../models/v1/Submission.js';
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

    const assignment = await Assignment.findById(assignmentId).lean();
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
    const submissionDoc = await Submission.create({
      assignment_id: assignment._id,
      student_id: resolvedStudentId,
      student_name: student_name ?? undefined,
      content: final_submission ?? '',
      status: 'submitted',
      chat_log: chat_log ? JSON.stringify(chat_log) : undefined,
      submitted_at: new Date()
    });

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
      docs = await Assignment.find().lean();
    } else {
      docs = await Assignment.find({ owner_id: authUser.userId }).lean();
    }

    res.status(200).json({ assignments: docs });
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
    const assignment = await Assignment.findById(assignmentId).lean();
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

    res.status(200).json({ assignment });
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
    const doc = await Assignment.create({
      title: body.title,
      unit_code: body.unit_code,
      description: body.description,
      due_at: new Date(body.due_date),
      domain: body.domain,
      rubric: {
        rubric_id: body.rubric.rubric_id,
        criteria: body.rubric.criteria.map(c => ({
          criterion_id: c.criterion_id,
          name: c.name,
          description: c.description,
          performance_descriptors: c.performance_descriptors
        }))
      },
      // record the creating user as owner
      owner_id: authUser.userId,
      isPublished: true
    });

    res.status(201).json({ success: true, assignment: doc });
  } catch (error) {
    logger.error('v2 createAssignment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
