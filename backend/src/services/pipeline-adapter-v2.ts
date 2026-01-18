import { SubmissionV2Document } from '../models/v2/Submission.js';
import { AssignmentResponseV2DTO } from '../types/dto/v2/assignment.js';
import { 
  EvaluationResponseSchema, 
  RcProfileResponseSchema,
  RcProfileSchema
} from '../types/dto/v2/submission.js';
import { llmPipelineServiceV2 } from './llm-pipeline-service-v2.js';
import logger from '../utils/logger.js';
import { z } from 'zod';

// Define the options interface as per your existing implementation
export interface PipelineAdapterV2Options {
  studMode?: boolean;
  stubs?: {
    getEvaluation?: (submission: unknown, assignment: unknown) => unknown;
    getRcProfile?: (submission: unknown, assignment: unknown) => unknown;
  } | null;
}

interface PipelineResult {
  evaluation: z.infer<typeof EvaluationResponseSchema> | null;
  rc_profile: z.infer<typeof RcProfileSchema> | null;
  status: 'success' | 'partial_success' | 'failed';
}

/**
 * Orchestrates the LLM evaluation and profiling flow with STUD_MODE support.
 * Implements the V2 "Best Effort" strategy for partial failures.
 */
export const evaluateSubmissionV2 = async (
  assignment: AssignmentResponseV2DTO,
  submission: SubmissionV2Document,
  opts?: PipelineAdapterV2Options
): Promise<PipelineResult> => {
  
  let evaluationData: z.infer<typeof EvaluationResponseSchema> | null = null;
  let rcProfileData: z.infer<typeof RcProfileSchema> | null = null;
  let finalStatus: 'success' | 'partial_success' | 'failed' = 'success';

  // --- 1. Orchestrate Evaluation (Critical Path) ---
  try {
    if (opts?.studMode && opts?.stubs?.getEvaluation) {
      // Use Stub logic for Evaluation
      const stub = opts.stubs.getEvaluation(submission, assignment);
      evaluationData = EvaluationResponseSchema.parse(stub);
    } else {
      // Use Real LLM Pipeline
      const assignmentDescription = String(assignment.description ?? '');
      const llmRequest = {
        domain: assignment.domain ?? 'General',
        assignment_description: assignmentDescription,
        rubric: llmPipelineServiceV2.convertRubricToLLMFormat(assignment.rubric ?? { rubric_id: 'unknown', criteria: [] }),
        submission: { final_submission: submission.final_submission }
      };  
      const result = await llmPipelineServiceV2.evaluateSubmission(llmRequest);
      evaluationData = EvaluationResponseSchema.parse(result);
    }
  } catch (err) {
    logger.error('Pipeline Adapter: Evaluation path failed', String(err));
    finalStatus = 'failed';
  }

  // --- 2. Orchestrate RC Profiling (Optional Path) ---
  // Only trigger if evaluation hasn't failed and a non-empty chat_log was provided
  if (finalStatus !== 'failed' && Array.isArray(submission.chat_log) && submission.chat_log.length > 0) {
    try {
      if (opts?.studMode && opts?.stubs?.getRcProfile) {
        // Use Stub logic for RC Profile
        const stub = opts.stubs.getRcProfile(submission, assignment);
        rcProfileData = RcProfileResponseSchema.parse(stub);
      } else {
        // Use Real LLM Pipeline
        const payload = {
          chatlog_id: submission.id,
          final_submission: submission.final_submission,
          chat_log: (submission.chat_log as { role: string; message: string }[]).map(item => ({
            message: item.message,
            role: item.role as "user" | "assistant" | "system"
          }))
        };
        const result = await llmPipelineServiceV2.generateRcProfile(payload);
        rcProfileData = RcProfileResponseSchema.parse(result);
      }
    } catch (err) {
      logger.warn('Pipeline Adapter: RC Profile path failed', String(err));
      finalStatus = 'partial_success';
    }
  }

  // --- 3. Persistence & Response ---
  submission.evaluation = evaluationData; 
  submission.rc_profile = rcProfileData;
  submission.pipeline_status = finalStatus;
  
  // Update record in database
  await submission.save();

  return {
    evaluation: evaluationData,
    rc_profile: rcProfileData,
    status: finalStatus
  };
};

export default { evaluateSubmissionV2 };