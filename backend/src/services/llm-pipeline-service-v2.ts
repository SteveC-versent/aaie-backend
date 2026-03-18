import axios from 'axios';
import logger from '../utils/logger.js';
import { z } from 'zod';
import { EvaluationResponseSchema, RcProfileResponseSchema } from '../types/dto/v2/submission.js';
import { AssignmentCreateDTO, RubricCriterionSchema } from '../types/dto/v2/assignment.js';

// The LLM Pipeline URL usually points to a FastAPI service
const LLM_PIPELINE_URL = process.env.LLM_PIPELINE_URL || 'http://localhost:8000';

// Infer types from Zod schemas to ensure consistency with the API contract
export type LLMEvaluationResponse = z.infer<typeof EvaluationResponseSchema>;
export type RCProfileResponse = z.infer<typeof RcProfileResponseSchema>;
export type RubricCriterion = z.infer<typeof RubricCriterionSchema>;

export interface LLMEvalRequest {
  domain: string;
  assignment_description: string;
  rubric: {
    rubric_id: string;
    criteria: Array<{
      criterion_id: string;
      name: string;
      description: string;
      performance_descriptors: {
        excellent: string;
        good: string;
        average: string;
        needs_improvement: string;
        poor: string;
      };
      weight: number;
    }>;
  };
  submission: {
    final_submission: string;
  };
}

export interface RCProfilePayload {
  chatlog_id?: string;
  final_submission: string;
  chat_log: Array<{ role: string; message: string }>;
}

export interface LLMRubric {
  rubric_id: string;
  criteria: Array<{
    criterion_id: string;
    name: string;
    description: string;
    weight: number;
    performance_descriptors: {
      excellent: string;
      good: string;
      average: string;
      needs_improvement: string;
      poor: string;
    };
  }>;
}

/**
 * Service to handle direct communication with the FastAPI LLM Pipeline.
 */
export const llmPipelineServiceV2 = {
  /**
   * Triggers the evaluation pipeline for a submission.
   */
  async evaluateSubmission(payload: LLMEvalRequest): Promise<LLMEvaluationResponse> {
    try {
      const response = await axios.post(`${LLM_PIPELINE_URL}/api/v2/evaluate`, payload, {
        timeout: 30000, // 30s timeout for LLM processing
      });
      return response.data as LLMEvaluationResponse;
    } catch (err) {
      logger.error('llm-pipeline-service-v2: evaluateSubmission failed', String(err));
      throw err;
    }
  },

  /**
   * Triggers the RC Profile generation pipeline.
   */
  async generateRcProfile(payload: RCProfilePayload): Promise<RCProfileResponse> {
    try {
      const response = await axios.post(`${LLM_PIPELINE_URL}/api/v2/rc_profile`, payload, {
        timeout: 30000,
      });
      return response.data as RCProfileResponse;
    } catch (err) {
      logger.error('llm-pipeline-service-v2: generateRcProfile failed', String(err));
      throw err;
    }
  },

  /**
   * Maps internal rubric structure to the specific shape expected by the LLM.
   * Ensures all performance descriptor keys are present to prevent validation errors.
   */
  convertRubricToLLMFormat(aaieRubric: AssignmentCreateDTO['rubric']): LLMRubric {
    if (!aaieRubric || !aaieRubric.criteria) return { rubric_id: 'unknown', criteria: [] };

    return {
      rubric_id: aaieRubric.rubric_id || 'unspecified',
      criteria: aaieRubric.criteria.map((c) => ({
        criterion_id: c.criterion_id,
        name: c.name || '',
        description: c.description || '',
        weight: c.weight || 0,
        performance_descriptors: {
          excellent: c.performance_descriptors?.excellent || '',
          good: c.performance_descriptors?.good || '',
          average: c.performance_descriptors?.average || '',
          needs_improvement: c.performance_descriptors?.needs_improvement || '',
          poor: c.performance_descriptors?.poor || '',
        },
      })),
    };
  },
};

export default llmPipelineServiceV2;