import { Request, Response } from 'express';
import SubmissionV2 from '../../models/v2/Submission.js';
import AssignmentV2 from '../../models/v2/Assignment.js';
import { llmPipelineService, LLMEvaluationResponse } from '../../services/llm-pipeline-service.js';
import { generateRcProfileV2 } from '../../services/pipeline-adapter-v2.js';
import logger from '../../utils/logger.js';

/**
 * POST /submissions/:submissionId/rc-profile
 * Manually (re-)generate RC profile for a submission. Requires chat_log present.
 */
export const reRunRcProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const submissionId = req.params.submissionId;
    const submission = await SubmissionV2.findById(submissionId);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    if (!submission.chat_log || submission.chat_log.length === 0) {
      res.status(422).json({ error: 'No chat_log present on submission to generate RC profile' });
      return;
    }

    let assignment;
    try {
      assignment = await AssignmentV2.findById(submission.assignment_id).lean();
    } catch (err) {
      logger.error('reRunRcProfile: failed to query AssignmentV2 by id', String(err));
      res.status(500).json({ error: 'Internal server error' });
      return;
    }

    if (!assignment) {
      logger.warn('reRunRcProfile: AssignmentV2 not found for submission', { submissionId, assignment_id: submission.assignment_id });
      res.status(404).json({ error: 'Assignment not found for submission' });
      return;
    }

    // Ownership / access check: only assignment owner (educator) or admin may generate RC profile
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
      llmResult = await generateRcProfileV2(assignment, submission, opts);
    } catch (err: unknown) {
      logger.error('rc-profile-controller: generateRcProfileV2 failed:', String(err));
      submission.pipeline_status = 'failed';
      await submission.save();
      res.status(503).json({ error: 'LLM pipeline unavailable', details: String(err) });
      return;
    }

    // If STUD_MODE stubs returned an RC profile object directly, use it as-is
    const llmResultAsRecord = llmResult as unknown as Record<string, unknown>;
    if (opts.studMode && llmResult && typeof llmResult === 'object' && (('ai_use_pattern' in llmResultAsRecord) || ('chatlog_id' in llmResultAsRecord))) {
      submission.rc_profile = llmResultAsRecord;
      submission.pipeline_status = 'success';
      await submission.save();
      res.status(200).json(llmResultAsRecord);
      return;
    }

    // Convert to AAIE-friendly format for RC profile if possible
    const aaieRecord = llmPipelineService.convertLLMResponseToAAIE(llmResult as LLMEvaluationResponse);

    // Safe extraction of nested properties without using `any`
    const classificationObj = (aaieRecord && typeof aaieRecord.classification === 'object') ? (aaieRecord.classification as Record<string, unknown>) : undefined;
    const aiUsePattern = classificationObj ? String(classificationObj['classification'] ?? undefined) : undefined;
    const rationale = classificationObj ? String(classificationObj['rationale'] ?? undefined) : undefined;
    const rubricScores = (aaieRecord && typeof aaieRecord.rubric_scores === 'object') ? (aaieRecord.rubric_scores as Record<string, unknown>) : undefined;
    const aiFeedback = aaieRecord && typeof aaieRecord.ai_feedback === 'string' ? aaieRecord.ai_feedback as string : undefined;

    // Embed RC profile directly on the submission (v2 MVP)
    const rcProfilePayload = {
      chatlog_id: submission.chat_log && submission.chat_log.length > 0 ? String(submission._id) : undefined,
      profile_generated_at: new Date(),
      scores: rubricScores ?? undefined,
      ai_use_pattern: aiUsePattern ?? undefined,
      process_notes: aiFeedback ?? undefined,
      indicator_metrics: rubricScores ?? undefined,
      explainability_evidence: { rationale: rationale ?? undefined }
    };

    submission.rc_profile = rcProfilePayload as unknown as Record<string, unknown>;
    submission.pipeline_status = 'success';
    // Note: metadata.stud_mode is managed centrally in submissions-controller.ts

    await submission.save();

    res.status(200).json(rcProfilePayload);
  } catch (error) {
    // Log stack if available to aid debugging
    logger.error('reRunRcProfile error:', String(error));
    res.status(500).json({ error: 'Internal server error' });
  }
};

export default { reRunRcProfile };
