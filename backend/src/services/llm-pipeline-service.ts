// LLM Pipeline Integration Service
// Connects the AAIE backend with the LLM evaluation pipeline

export interface LLMPipelineConfig {
  baseUrl: string;
  timeout: number;
  retryAttempts: number;
}

import logger from '../utils/logger.js';

export interface LLMEvalRequest {
  domain: string;
  prompt: string;
  rubric: {
    rubric_id: string;
    criteria: Array<{
      criterion_id: string;
      name: string;
      description?: string;
      performance_descriptors?: unknown;
    }>;
  };
  submission: string;
  actual_label?: 'AI' | 'Human' | 'Hybrid';
}

export interface LLMClassificationResponse {
  label: 'AI' | 'Human' | 'Hybrid';
  confidence: number;
}

export interface LLMConfidenceResponse {
  confidence: number;
}

export interface LLMCriterionRating {
  criterion_id: string;
  name: string;
  rating: 'excellent' | 'good' | 'average' | 'needs improvement' | 'poor';
}

export interface LLMRubricScoresResponse {
  scores: LLMCriterionRating[];
}

export interface LLMOverallFeedbackResponse {
  feedback: string;
}

export interface LLMEvaluationResponse {
  classification: LLMClassificationResponse;
  rubric_scores: LLMRubricScoresResponse;
  feedback: string | {
    overall_grade: string;
    reasoning: string;
    criteria: Array<{
      criterion_id: string;
      reasoning: string;
      rating: string;
    }>;
    strengths: string;
    weaknesses: string;
    improvement_tips: string;
  };
}

export class LLMPipelineService {
  private config: LLMPipelineConfig;
  private static instance: LLMPipelineService;

  private constructor(config: LLMPipelineConfig) {
    this.config = config;
  }

  public static getInstance(config?: LLMPipelineConfig): LLMPipelineService {
    if (!LLMPipelineService.instance) {
      if (!config) {
        throw new Error('LLMPipelineService must be initialized with config first');
      }
      LLMPipelineService.instance = new LLMPipelineService(config);
    }
    return LLMPipelineService.instance;
  }

  /**
   * Classify a submission as AI, Human, or Hybrid
   */
  async classifySubmission(request: LLMEvalRequest): Promise<LLMClassificationResponse> {
    return this.makeRequest<LLMClassificationResponse>('/api/v1/classification', request);
  }

  /**
   * Get confidence score for classification
   */
  async getConfidence(request: LLMEvalRequest): Promise<LLMConfidenceResponse> {
    return this.makeRequest<LLMConfidenceResponse>('/api/v1/confidence', request);
  }

  /**
   * Get rubric-based scores
   */
  async getRubricScores(request: LLMEvalRequest): Promise<LLMRubricScoresResponse> {
    return this.makeRequest<LLMRubricScoresResponse>('/api/v1/rubric-scores', request);
  }

  /**
   * Get overall feedback
   */
  async getFeedback(request: LLMEvalRequest): Promise<LLMOverallFeedbackResponse> {
    return this.makeRequest<LLMOverallFeedbackResponse>('/api/v1/feedback', request);
  }

  /**
   * Get comprehensive evaluation (all endpoints combined)
   */
  async evaluateSubmission(request: LLMEvalRequest): Promise<LLMEvaluationResponse> {
    return this.makeRequest<LLMEvaluationResponse>('/api/v1/evaluate', request);
  }

  /**
   * Make HTTP request to LLM pipeline
   */
  private async makeRequest<T>(endpoint: string, data: LLMEvalRequest): Promise<T> {
    const url = `${this.config.baseUrl}${endpoint}`;
    
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= this.config.retryAttempts; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();
        return result as T;

      } catch (error) {
        lastError = error as Error;
        logger.warn(`LLM Pipeline request attempt ${attempt} failed:`, error);

        if (attempt < this.config.retryAttempts) {
          // Optimized backoff - shorter delays for faster processing
          const delay = Math.min(1000 * attempt, 3000); // Max 3 seconds delay
          logger.info(`Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(`LLM Pipeline request failed after ${this.config.retryAttempts} attempts: ${lastError?.message}`);
  }

  /**
   * Health check for LLM pipeline
   */
  async healthCheck(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch(`${this.config.baseUrl}/docs`, {
        method: 'GET',
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      return response.ok;
    } catch (error) {
      logger.error('LLM Pipeline health check failed:', error);
      return false;
    }
  }

  /**
   * Convert AAIE rubric format to LLM pipeline format
   */
  convertRubricToLLMFormat(aaieRubric: unknown): LLMEvalRequest['rubric'] {
    const rb = (aaieRubric && typeof aaieRubric === 'object') ? aaieRubric as Record<string, unknown> : {};
    const criteria = Array.isArray(rb.criteria) ? (rb.criteria as unknown[]) : [];
    return {
      rubric_id: String(rb.id ?? rb.rubric_id ?? 'default_rubric'),
      criteria: criteria.map(c => {
        const crit = (c && typeof c === 'object') ? c as Record<string, unknown> : {};
        return {
          criterion_id: String(crit.id ?? crit.criterion_id ?? crit.name ?? ''),
          name: String(crit.name ?? ''),
          description: crit.description ? String(crit.description) : undefined,
          performance_descriptors: crit.performance_descriptors ?? crit.descriptors ?? undefined
        } as LLMEvalRequest['rubric']['criteria'][number];
      })
    };
  }

  /**
   * Convert LLM response to AAIE format
   */
  convertLLMResponseToAAIE(llmResponse: LLMEvaluationResponse): Record<string, unknown> {
    // Determine the appropriate feedback formatting method
    let formattedFeedback: string;

    if (typeof llmResponse.feedback === 'string') {
      formattedFeedback = this.formatStringFeedback(llmResponse.feedback);
    } else if (llmResponse.feedback && typeof llmResponse.feedback === 'object') {
      formattedFeedback = this.formatStructuredFeedback(llmResponse.feedback as Record<string, unknown>);
    } else {
      formattedFeedback = 'No feedback provided.';
    }
    const rationale = (llmResponse.feedback && typeof llmResponse.feedback === 'object' && 'reasoning' in llmResponse.feedback) ? String((llmResponse.feedback as Record<string, unknown>).reasoning) : 'Generated by LLM pipeline';

    return {
      classification: {
        classification: llmResponse.classification.label,
        confidence: llmResponse.classification.confidence,
        rationale
      },
      rubric_scores: this.convertRubricScoresToAAIE(llmResponse.rubric_scores),
      ai_feedback: formattedFeedback
    } as Record<string, unknown>;
  }

  private convertRubricScoresToAAIE(rubricScores: LLMRubricScoresResponse): Record<string, string> {
    const scoreMap: Record<string, string> = {
      'excellent': 'excellent',
      'good': 'good', 
      'average': 'average',
      'needs improvement': 'needs_improvement',
      'poor': 'poor'
    };

    const convertedScores: Record<string, string> = {};
    
    // If we have individual criterion scores, use them
    if (rubricScores.scores && rubricScores.scores.length > 0) {
      rubricScores.scores.forEach(score => {
        convertedScores[score.criterion_id] = scoreMap[score.rating] || 'average';
      });
    } else {
      // Default fallback for all criteria
      convertedScores.content_quality = 'average';
      convertedScores.authenticity = 'average';
      convertedScores.writing_style = 'average';
    }

    return convertedScores;
  }

  private formatStructuredFeedback(feedback: Record<string, unknown>): string {
    let formatted = '';

    // Overall grade and reasoning
    if ('overall_grade' in feedback && feedback.overall_grade) {
      formatted += `Overall Grade: ${String(feedback.overall_grade)}\n\n`;
    }

    if ('reasoning' in feedback && feedback.reasoning) {
      formatted += `Reasoning: ${String(feedback.reasoning)}\n\n`;
    }

    // Strengths
    if ('strengths' in feedback && feedback.strengths) {
      formatted += `Strengths:\n${String(feedback.strengths)}\n\n`;
    }

    // Weaknesses
    if ('weaknesses' in feedback && feedback.weaknesses) {
      formatted += `Areas for Improvement:\n${String(feedback.weaknesses)}\n\n`;
    }

    // Improvement tips
    if ('improvement_tips' in feedback && feedback.improvement_tips) {
      formatted += `Suggestions for Improvement:\n${String(feedback.improvement_tips)}`;
    }

    return formatted.trim().replace(/\n/g, '\n');
  }

  private formatFeedback(feedback: LLMOverallFeedbackResponse['feedback']): string {
    // This method is kept for backward compatibility with simple feedback responses
    if (typeof feedback === 'string') {
      // If it's a string, try to format it with proper line breaks
      return this.formatStringFeedback(feedback);
    }
    return JSON.stringify(feedback);
  }

  private formatStringFeedback(feedback: string): string {
    // Parse the feedback string and add proper line breaks
    let formatted = feedback;
    
    // Add line breaks after each section
    formatted = formatted.replace(/Overall Grade:/g, '\nOverall Grade:');
    formatted = formatted.replace(/Reasoning:/g, '\n\nReasoning:');
    formatted = formatted.replace(/Strengths:/g, '\n\nStrengths:');
    formatted = formatted.replace(/Areas for Improvement:/g, '\n\nAreas for Improvement:');
    formatted = formatted.replace(/Suggestions for Improvement:/g, '\n\nSuggestions for Improvement:');
    
    // Clean up any double line breaks
    formatted = formatted.replace(/\n\n\n+/g, '\n\n');
    
    return formatted.trim();
  }
}

// Optimized configuration for better performance
const defaultConfig: LLMPipelineConfig = {
  baseUrl: process.env.LLM_PIPELINE_URL || 'http://localhost:8000',
  timeout: 30000, // Increased to 30 seconds for LLM processing
  retryAttempts: 3 // Increased retry attempts for better reliability
};

// Export singleton instance
export const llmPipelineService = LLMPipelineService.getInstance(defaultConfig);
