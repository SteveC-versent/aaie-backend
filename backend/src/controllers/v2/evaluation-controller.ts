import { Request, Response } from 'express';
import SubmissionV2 from '../../models/v2/Submission.js';
import AssignmentV2 from '../../models/v2/Assignment.js';
import { evaluateSubmissionV2 } from '../../services/pipeline-adapter-v2.js';
import logger from '../../utils/logger.js';

/**
 * POST /submissions/:submissionId/evaluate
 * Manually re-run evaluation for an existing submission.
 */
export const reRunEvaluation = async (req: Request, res: Response): Promise<void> => {
  try {
    const submissionId = req.params.submissionId;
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

    if (!assignment.rubric) {
      res.status(422).json({ error: 'Assignment missing rubric for evaluation' });
      return;
    }

    // Ownership / access check: only assignment owner (educator) or admin may re-run evaluation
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

    const opts = { studMode: Boolean(res.locals.studMode), stubs: res.locals.stubs ?? null };
    let llmResult = null;
    try {
      llmResult = await evaluateSubmissionV2(assignment, submission, opts);
    } catch (err: unknown) {
      logger.warn('evaluation-controller: pipeline-adapter evaluateSubmissionV2 failed', String(err));
      submission.pipeline_status = 'failed';
      try { await submission.save(); } catch (e) { logger.warn('evaluation-controller: save failed', String(e)); }
      res.status(503).json({ error: 'LLM pipeline unavailable', details: String(err) });
      return;
    }

    // Persist evaluation results and mark pipeline status
    submission.evaluation = llmResult as unknown as Record<string, unknown>;
    submission.pipeline_status = 'success';
    // If running in STUD_MODE, tag the submission metadata
    try {
      if ((res.locals && res.locals.studMode)) {
        submission.set('metadata', { stud_mode: true });
      }
    } catch (err) {
      logger.warn('evaluation-controller: failed to set stud_mode metadata', String(err));
    }

    await submission.save();

    res.status(200).json(llmResult);
  } catch (error) {
    logger.error('reRunEvaluation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export default { reRunEvaluation };
