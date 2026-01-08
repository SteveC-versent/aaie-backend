import { llmPipelineService, LLMEvalRequest, LLMEvaluationResponse } from './llm-pipeline-service.js';
import logger from '../utils/logger.js';

export interface PipelineAdapterV2Options {
  studMode?: boolean;
  stubs?: {
    getEvaluation?: (submission: unknown, assignment: unknown) => LLMEvaluationResponse | unknown;
    getRcProfile?: (submission: unknown, assignment: unknown) => LLMEvaluationResponse | unknown;
  } | null;
}

/**
 * Evaluate a submission using the v2 adapter.
 * - Uses stubs when `studMode` and `stubs` provided.
 * - Converts AAIE rubric to LLM format and calls llmPipelineService.evaluateSubmission.
 */
export async function evaluateSubmissionV2(assignment: unknown, submission: unknown, opts?: PipelineAdapterV2Options): Promise<LLMEvaluationResponse> {
  // If STUD_MODE enabled with stubs, return deterministic stub
  if (opts?.studMode && opts?.stubs && typeof opts.stubs.getEvaluation === 'function') {
    try {
      const stub = opts.stubs.getEvaluation(submission, assignment) as LLMEvaluationResponse | unknown;
      return stub as LLMEvaluationResponse;
    } catch (err: unknown) {
      logger.warn('pipeline-adapter-v2: stub getEvaluation failed', String(err));
      throw err as Error;
    }
  }

  // Build LLMEvalRequest using assignment and submission
  const aaieAssignment = (assignment && typeof assignment === 'object') ? assignment as Record<string, unknown> : {};
  const aaieSubmission = (submission && typeof submission === 'object') ? submission as Record<string, unknown> : {};

  // Map frontend -> pipeline: prefer `assignment_description`, fallback to `description`.
  const prompt = String(aaieAssignment.assignment_description ?? aaieAssignment.description ?? '');

  const llmRequest: LLMEvalRequest = {
    domain: String(aaieAssignment.domain ?? 'General'),
    prompt,
    rubric: llmPipelineService.convertRubricToLLMFormat(aaieAssignment.rubric ?? {}),
    submission: String(aaieSubmission.final_submission ?? aaieSubmission.content ?? ''),
    actual_label: undefined
  };

  try {
    const result = await llmPipelineService.evaluateSubmission(llmRequest);
    return result as LLMEvaluationResponse;
  } catch (err) {
    logger.warn('pipeline-adapter-v2: llmPipelineService.evaluateSubmission failed', String(err));
    throw err as Error;
  }
}

/**
 * Generate RC profile for a submission using v2 adapter.
 * Currently uses the same LLM evaluate call but kept separate for future specialization.
 */
export async function generateRcProfileV2(assignment: unknown, submission: unknown, opts?: PipelineAdapterV2Options): Promise<LLMEvaluationResponse> {
  if (opts?.studMode && opts?.stubs && typeof opts.stubs.getRcProfile === 'function') {
    try {
      const stub = opts.stubs.getRcProfile(submission, assignment) as LLMEvaluationResponse | unknown;
      return stub as LLMEvaluationResponse;
    } catch (err: unknown) {
      logger.warn('pipeline-adapter-v2: stub getRcProfile failed', String(err));
      throw err as Error;
    }
  }

  const aaieAssignment = (assignment && typeof assignment === 'object') ? assignment as Record<string, unknown> : {};
  const aaieSubmission = (submission && typeof submission === 'object') ? submission as Record<string, unknown> : {};

  // Map frontend -> pipeline: prefer `assignment_description`, fallback to `description`.
  const prompt = String(aaieAssignment.assignment_description ?? aaieAssignment.description ?? '');

  const llmRequest: LLMEvalRequest = {
    domain: String(aaieAssignment.domain ?? 'General'),
    prompt,
    rubric: llmPipelineService.convertRubricToLLMFormat(aaieAssignment.rubric ?? {}),
    submission: String(aaieSubmission.final_submission ?? aaieSubmission.content ?? ''),
    actual_label: undefined
  };

  try {
    const result = await llmPipelineService.evaluateSubmission(llmRequest);
    return result as LLMEvaluationResponse;
  } catch (err) {
    logger.warn('pipeline-adapter-v2: llmPipelineService.evaluateSubmission (rc) failed', String(err));
    throw err as Error;
  }
}

export default { evaluateSubmissionV2, generateRcProfileV2 };
