import { Request, Response } from 'express';
import mongoose from 'mongoose';
import logger from '../../utils/logger.js';
import { Submission, Assignment, Evaluation, File } from '../../models/v1/index.js';

type ReqWithUser = Request & { user?: { userId?: string } };

function asRecord(x: unknown): Record<string, unknown> {
  return (typeof x === 'object' && x !== null) ? x as Record<string, unknown> : {};
}

export const listSubmissions = async (req: ReqWithUser, res: Response): Promise<void> => {
  try {
    const userAssignments = await Assignment.find({ owner_id: req.user!.userId }).select('_id');
    const assignmentIds = userAssignments.map(a => a._id);

    const assignmentFilter = req.query.assignment as string | undefined;
    let queryFilter: Record<string, unknown> = { assignment_id: { $in: assignmentIds } };

    if (assignmentFilter) {
      const targetAssignment = await Assignment.findOne({ _id: assignmentFilter, owner_id: req.user!.userId });
      if (!targetAssignment) {
        res.status(404).json({ error: 'Assignment not found or access denied' });
        return;
      }
      queryFilter = { assignment_id: assignmentFilter };
    }

    const submissions = await Submission.find(queryFilter).sort({ created_at: -1 }).populate('assignment_id', 'title unit_code');

    const result = await Promise.all(submissions.map(async (s: unknown) => {
      const sRec = asRecord(s);
      const sId = sRec._id as unknown;
      const evalDoc = await Evaluation.findOne({ submission_id: sId });
      const sWithToObject = s as unknown as { toObject?: () => Record<string, unknown> };
      const submission = (typeof sWithToObject.toObject === 'function') ? sWithToObject.toObject() : sRec;
      const assignmentRec = asRecord(sRec.assignment_id);
      return {
        ...submission,
        id: submission._id,
        assignment_id: assignmentRec._id ?? sRec.assignment_id,
        assignment: Object.keys(assignmentRec).length > 0 ? { title: String(assignmentRec.title ?? ''), unit_code: String(assignmentRec.unit_code ?? '') } : undefined,
        evaluation: evalDoc ? {
          classification: evalDoc.classification,
          confidence: evalDoc.confidence,
          rubric_scores: evalDoc.rubric_scores,
          llm_feedback: evalDoc.llm_feedback,
          teacher_notes: evalDoc.teacher_notes,
          evaluation_history: evalDoc.evaluation_history
        } : null
      };
    }));

    res.json(result);
  } catch (error) {
    logger.error('Controller: listSubmissions error', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
};

export const getSubmissionById = async (req: ReqWithUser, res: Response): Promise<void> => {
  try {
    const submission = await Submission.findById(req.params.id).populate('assignment_id');
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    const assignment = await Assignment.findOne({ _id: submission.assignment_id, owner_id: req.user!.userId });
    if (!assignment) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const evaluation = await Evaluation.findOne({ submission_id: submission._id });
    const submissionData = submission.toObject();

    const assignmentRec = asRecord(submission.assignment_id);
    res.json({
      ...submissionData,
      id: submissionData._id,
      assignment_id: assignmentRec._id ?? submission.assignment_id,
      assignment: Object.keys(assignmentRec).length > 0 ? { title: String(assignmentRec.title ?? ''), unit_code: String(assignmentRec.unit_code ?? '') } : undefined,
      evaluation: evaluation ? {
        classification: evaluation.classification,
        confidence: evaluation.confidence,
        rubric_scores: evaluation.rubric_scores,
        llm_feedback: evaluation.llm_feedback,
        teacher_notes: evaluation.teacher_notes,
        evaluation_history: evaluation.evaluation_history
      } : null
    });
  } catch (error) {
    logger.error('Controller: getSubmissionById error', error);
    res.status(500).json({ error: 'Failed to fetch submission' });
  }
};

export const updateStatus = async (req: ReqWithUser, res: Response): Promise<void> => {
  try {
    const { status, teacher_notes } = req.body as { status?: string; teacher_notes?: string };
    if (!status || !['draft', 'submitted', 'reviewed', 'needs_followup', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    const assignment = await Assignment.findOne({ _id: submission.assignment_id, owner_id: req.user!.userId });
    if (!assignment) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    submission.status = status as unknown as (typeof submission.status);
    submission.reviewed_at = new Date();
    submission.reviewed_by = new mongoose.Types.ObjectId(req.user!.userId);
    await submission.save();

    let evaluation = await Evaluation.findOne({ submission_id: submission._id });
    if (!evaluation) {
      evaluation = new Evaluation({
        submission_id: submission._id,
        classification: 'Human',
        confidence: 1.0,
        rubric_scores: {},
        teacher_notes: teacher_notes || '',
        evaluated_by: new mongoose.Types.ObjectId(req.user!.userId)
      });
    } else {
      if (teacher_notes !== undefined) {
        evaluation.teacher_notes = teacher_notes;
      }
      evaluation.evaluated_by = new mongoose.Types.ObjectId(req.user!.userId);
    }
    await evaluation.save();

    const submissionData = submission.toObject();
    const evaluationData = evaluation.toObject();

    res.json({
      ...submissionData,
      id: submissionData._id,
      evaluation: {
        classification: evaluationData.classification,
        confidence: evaluationData.confidence,
        rubric_scores: evaluationData.rubric_scores,
        llm_feedback: evaluationData.llm_feedback,
        teacher_notes: evaluationData.teacher_notes,
        evaluation_history: evaluationData.evaluation_history
      }
    });
  } catch (error) {
    logger.error('Controller: updateStatus error', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
};

export const updateAIFeedback = async (req: ReqWithUser, res: Response): Promise<void> => {
  try {
    const { llm_feedback } = req.body as { llm_feedback?: unknown };
    if (llm_feedback === undefined) {
      res.status(400).json({ error: 'AI feedback is required' });
      return;
    }

    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    const assignment = await Assignment.findOne({ _id: submission.assignment_id, owner_id: req.user!.userId });
    if (!assignment) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    let evaluation = await Evaluation.findOne({ submission_id: submission._id });
    const feedbackStr = typeof llm_feedback === 'string' ? llm_feedback : JSON.stringify(llm_feedback);
    if (!evaluation) {
      evaluation = new Evaluation({
        submission_id: submission._id,
        classification: 'Human',
        confidence: 1.0,
        rubric_scores: {},
        llm_feedback: feedbackStr,
        evaluated_by: new mongoose.Types.ObjectId(req.user!.userId)
      });
    } else {
      evaluation.llm_feedback = feedbackStr;
      evaluation.evaluated_by = new mongoose.Types.ObjectId(req.user!.userId);
      evaluation.evaluation_history = evaluation.evaluation_history || [];
      evaluation.evaluation_history.push({
        timestamp: new Date(),
        classification: evaluation.classification,
        confidence: evaluation.confidence,
        rubric_scores: evaluation.rubric_scores,
        llm_feedback: feedbackStr,
        teacher_notes: evaluation.teacher_notes
      });
    }
    await evaluation.save();

    const evaluationData = evaluation.toObject();
    res.json({ llm_feedback: evaluationData.llm_feedback, evaluation_history: evaluationData.evaluation_history });
  } catch (error) {
    logger.error('Controller: updateAIFeedback error', error);
    res.status(500).json({ error: 'Failed to update AI feedback' });
  }
};

export const updateSubmission = async (req: ReqWithUser, res: Response): Promise<void> => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    const assignment = await Assignment.findOne({ _id: submission.assignment_id, owner_id: req.user!.userId });
    if (!assignment) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const allowedFields = ['student_id', 'student_name', 'content', 'file_url', 'chat_log', 'status'];
    const updateData: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if ((req.body as Record<string, unknown>)[field] !== undefined) {
        updateData[field] = (req.body as Record<string, unknown>)[field];
      }
    }

    if ((req.body as Record<string, unknown>).status && (req.body as Record<string, unknown>).teacher_notes) {
      const evaluation = await Evaluation.findOne({ submission_id: submission._id });
      if (evaluation) {
        evaluation.teacher_notes = (req.body as Record<string, unknown>).teacher_notes as string;
        await evaluation.save();
      }
    }

    const updatedSubmission = await Submission.findByIdAndUpdate(req.params.id, updateData, { new: true });
    const updatedWithToObject = updatedSubmission as unknown as { toObject?: () => Record<string, unknown> } | null;
    const submissionData = (updatedWithToObject && typeof updatedWithToObject.toObject === 'function')
      ? updatedWithToObject.toObject()
      : asRecord(updatedSubmission);
    res.json({ ...submissionData, id: submissionData._id });
  } catch (error) {
    logger.error('Controller: updateSubmission error', error);
    res.status(500).json({ error: 'Failed to update submission' });
  }
};

export const deleteSubmission = async (req: ReqWithUser, res: Response): Promise<void> => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    const assignment = await Assignment.findOne({ _id: submission.assignment_id, owner_id: req.user!.userId });
    if (!assignment) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    await Evaluation.deleteOne({ submission_id: submission._id });
    await Submission.deleteOne({ _id: submission._id });
    await File.deleteMany({ submission_id: submission._id });

    res.status(204).end();
  } catch (error) {
    logger.error('Controller: deleteSubmission error', error);
    res.status(500).json({ error: 'Failed to delete submission' });
  }
};

export const createSubmission = async (req: ReqWithUser, res: Response): Promise<void> => {
  try {
    const data = req.body;
    const s = new Submission(data);
    const saved = await s.save();
    res.status(201).json({ success: true, submission: saved });
  } catch (error) {
    logger.error('Controller: createSubmission error', error);
    res.status(500).json({ success: false, error: 'Failed to create submission' });
  }
};

export default {
  listSubmissions,
  getSubmissionById,
  updateStatus,
  updateAIFeedback,
  updateSubmission,
  deleteSubmission,
  createSubmission
};
