// LLM Pipeline Integration Service
// Connects the AAIE backend with the LLM evaluation pipeline

export interface LLMPipelineConfig {
  baseUrl: string;
  timeout: number;
  retryAttempts: number;
}

export interface LLMEvalRequest {
  domain: string;
  prompt: string;
  rubric: {
    rubric_id: string;
    criteria: Array<{
      criterion_id: string;
      name: string;
      description?: string;
      performance_descriptors?: any;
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
        console.warn(`LLM Pipeline request attempt ${attempt} failed:`, error);
        
        if (attempt < this.config.retryAttempts) {
          // Optimized backoff - shorter delays for faster processing
          const delay = Math.min(1000 * attempt, 3000); // Max 3 seconds delay
          console.log(`Retrying in ${delay}ms...`);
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
      console.error('LLM Pipeline health check failed:', error);
      return false;
    }
  }

  /**
   * Convert AAIE rubric format to LLM pipeline format
   */
  convertRubricToLLMFormat(aaieRubric: any): LLMEvalRequest['rubric'] {
    return {
      rubric_id: aaieRubric.id || aaieRubric.rubric_id || 'default_rubric',
      criteria: aaieRubric.criteria?.map((criterion: any) => ({
        criterion_id: criterion.id || criterion.criterion_id || criterion.name,
        name: criterion.name,
        description: criterion.description,
        performance_descriptors: criterion.performance_descriptors || criterion.descriptors,
      })) || []
    };
  }

  /**
   * Convert LLM response to AAIE format
   */
  convertLLMResponseToAAIE(llmResponse: LLMEvaluationResponse): any {
    // Determine the appropriate feedback formatting method
    let formattedFeedback: string;
    
    if (typeof llmResponse.feedback === 'string') {
      // If feedback is a string, use string formatting
      formattedFeedback = this.formatStringFeedback(llmResponse.feedback);
    } else if (llmResponse.feedback && typeof llmResponse.feedback === 'object') {
      // If feedback is structured, use structured formatting
      formattedFeedback = this.formatStructuredFeedback(llmResponse.feedback);
    } else {
      // Fallback
      formattedFeedback = 'No feedback provided.';
    }

    return {
      classification: {
        classification: llmResponse.classification.label,
        confidence: llmResponse.classification.confidence,
        rationale: (llmResponse.feedback as any)?.reasoning || 'Generated by LLM pipeline'
      },
      rubric_scores: this.convertRubricScoresToAAIE(llmResponse.rubric_scores),
      ai_feedback: formattedFeedback
    };
  }

  private convertRubricScoresToAAIE(rubricScores: LLMRubricScoresResponse): any {
    const scoreMap: Record<string, string> = {
      'excellent': 'excellent',
      'good': 'good', 
      'average': 'average',
      'needs improvement': 'needs_improvement',
      'poor': 'poor'
    };

    const convertedScores: any = {};
    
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

  private formatStructuredFeedback(feedback: LLMEvaluationResponse['feedback']): string {
    // Type guard to check if feedback is structured
    if (typeof feedback === 'string') {
      return this.formatStringFeedback(feedback);
    }
    
    let formatted = '';
    
    // Overall grade and reasoning
    if (feedback.overall_grade) {
      formatted += `Overall Grade: ${feedback.overall_grade}\n\n`;
    }
    
    if (feedback.reasoning) {
      formatted += `Reasoning: ${feedback.reasoning}\n\n`;
    }
    
    // Strengths
    if (feedback.strengths) {
      formatted += `Strengths:\n${feedback.strengths}\n\n`;
    }
    
    // Weaknesses
    if (feedback.weaknesses) {
      formatted += `Areas for Improvement:\n${feedback.weaknesses}\n\n`;
    }
    
    // Improvement tips
    if (feedback.improvement_tips) {
      formatted += `Suggestions for Improvement:\n${feedback.improvement_tips}`;
    }
    
    // Ensure proper line breaks are preserved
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
