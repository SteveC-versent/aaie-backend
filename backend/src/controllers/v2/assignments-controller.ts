import { Request, Response } from 'express';
import Assignment from '../../models/v1/Assignment.js';
import Submission from '../../models/v1/Submission.js';
import { llmPipelineService, LLMEvalRequest } from '../../services/llm-pipeline-service.js';
import logger from '../../utils/logger.js';

/**
 * POST /assignments/:id/submit
 * Minimal v2 submit handler that creates a Submission and calls the LLM pipeline.
 * It maps `description` -> `assignment_description` for the external LLM pipeline.
 */
export const submit = async (req: Request, res: Response): Promise<void> => {
  try {
    const assignmentId = req.params.id;
    const { student_id, student_name, final_submission, chat_log } = req.body;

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

    // Persist submission minimally
    const submissionDoc = await Submission.create({
      assignment_id: assignment._id,
      student_id: student_id ?? 'unknown',
      student_name: student_name ?? undefined,
      content: final_submission ?? '',
      status: 'submitted',
      chat_log: chat_log ? JSON.stringify(chat_log) : undefined,
      submitted_at: new Date()
    });

    // Build LLM request payload and map `description` -> `assignment_description`
    const llmRequest: LLMEvalRequest = {
      domain: assignment.domain ?? 'General',
      // Keep existing `prompt` field for compatibility; also include assignment_description
      prompt: assignment.prompt_text ?? assignment.description ?? '',
      rubric: assignment.rubric as unknown as LLMEvalRequest['rubric'],
      submission: final_submission ?? '',
      actual_label: undefined
    };

    // Call the pipeline (may throw) and capture results
    let llmResult = null;
    try {
      llmResult = await llmPipelineService.evaluateSubmission(llmRequest);
    } catch (err) {
      logger.warn('LLM pipeline call failed for v2 submit:', err);
      // Return submission saved but pipeline failed
      res.status(201).json({ submission_id: submissionDoc._id, pipeline: 'failed' });
      return;
    }

    // Return combined response
    res.status(201).json({ submission_id: submissionDoc._id, pipeline: 'success', result: llmResult });
  } catch (error) {
    logger.error('v2 submit handler error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export default { submit };
