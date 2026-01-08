import { Request, Response } from 'express';
import SubmissionV2 from '../../models/v2/Submission.js';
import AssignmentV2 from '../../models/v2/Assignment.js';
import logger from '../../utils/logger.js';
import { SubmissionStatusUpdateDTO } from '../../types/dto/v2/submission.js';

/**
 * GET /submissions/:submissionId
 * Educator/admin only. Educators may only access submissions for assignments they own.
 */
export const getSubmission = async (req: Request, res: Response): Promise<void> => {
  try {
    const submissionId = req.params.submissionId;
    const submission = await SubmissionV2.findById(submissionId).lean();
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    const assignment = await AssignmentV2.findById(submission.assignment_id).lean();
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found for submission' });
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

    res.status(200).json(submission);
  } catch (err) {
    logger.error('getSubmission error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * PATCH /submissions/:submissionId/status
 * Update submission status and optional educator notes. Educator/admin only; educators only for assignments they own.
 */
export const updateSubmissionStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const submissionId = req.params.submissionId;
    const body = (req as Request & { validatedBody?: SubmissionStatusUpdateDTO }).validatedBody;
    const submission = await SubmissionV2.findById(submissionId);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    const assignment = await AssignmentV2.findById(submission.assignment_id).lean();
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found for submission' });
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

    // Apply updates
    if (body) {
      submission.status = body.status;
      if (body.educator_notes !== undefined) submission.set('educator_notes', body.educator_notes as unknown);
      submission.updated_at = new Date();
      // If running in STUD_MODE, tag the submission metadata
      try {
        if ((res.locals && res.locals.studMode)) {
          submission.set('metadata', { stud_mode: true });
        }
      } catch (err) {
        logger.warn('submissions-controller:updateSubmissionStatus failed to set stud_mode metadata', String(err));
      }
      await submission.save();
    }

    // Return the saved submission (including embedded rc_profile if present)
    const out = await SubmissionV2.findById(submission._id).lean();
    res.status(200).json({ success: true, submission: out });
  } catch (err) {
    logger.error('updateSubmissionStatus error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export default { getSubmission, updateSubmissionStatus };
