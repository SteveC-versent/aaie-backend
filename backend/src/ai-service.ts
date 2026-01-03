// AI Service - Integration with LLM Pipeline

import { llmPipelineService, LLMEvalRequest, LLMEvaluationResponse } from './services/llm-pipeline-service.js'; 
import logger from './utils/logger.js';

export interface AIClassification {
  classification: 'Human' | 'AI' | 'Hybrid';
  confidence: number;
}

export interface RubricScore {
  content_quality: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
  authenticity: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
  writing_style: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
}

export interface AIEvaluation {
  classification: AIClassification;
  rubric_scores: RubricScore;
  ai_feedback: string;
}

// Mock AI API endpoints - replace these with real AI service calls
// const MOCK_AI_BASE_URL = process.env.AI_SERVICE_URL || 'https://api.ai-service.com';

export class AIService {
  private static instance: AIService;
  private evaluationCache: Map<string, AIEvaluation> = new Map();
  private cacheTimeout: number = 5 * 60 * 1000; // 5 minutes cache timeout
  
  private constructor() {}
  
  public static getInstance(): AIService {
    if (!AIService.instance) {
      AIService.instance = new AIService();
    }
    return AIService.instance;
  }

  /**
   * Classify if a submission was written by human, AI, or hybrid
   * Now uses real LLM pipeline by default with fallback to mock
   */
  async classifySubmission(content: string, domain: string = 'Accounting'): Promise<AIClassification> {
    try {
      // Try to use real LLM pipeline first
      return await this.classifySubmissionWithLLM(content, domain);
    } catch (error) {
      logger.error('LLM classification failed, using fallback:', error);
      
      // Fallback to mock implementation
      await this.simulateAPICall();
      
      // Simulate different classifications based on content characteristics
      const wordCount = content.split(/\s+/).length; 
      const hasComplexSentences = content.includes('.') && content.includes(',');
      const hasPersonalPronouns = /\b(I|me|my|we|our)\b/i.test(content);
      
      let classification: 'Human' | 'AI' | 'Hybrid';
      let confidence: number;
      
      if (hasPersonalPronouns && hasComplexSentences && wordCount > 50) {
        classification = 'Human';
        confidence = 0.85 + Math.random() * 0.1;
      } else if (wordCount < 30 || !hasComplexSentences) {
        classification = 'AI';
        confidence = 0.75 + Math.random() * 0.15;
      } else {
        classification = 'Hybrid';
        confidence = 0.65 + Math.random() * 0.2;
      }
      
      return { classification, confidence };
    }
  }

  /**
   * Score a submission using rubric criteria
   */
  async scoreRubric(content: string): Promise<RubricScore> {
    try {
      // TODO: Replace with real AI API call
      // const response = await fetch(`${MOCK_AI_BASE_URL}/rubric-score`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ content })
      // });
      // return await response.json();

      // Mock implementation
      await this.simulateAPICall();
      
      // Simulate rubric scoring based on content characteristics
      const wordCount = content.split(/\s+/).length;
      const hasCitations = /\b(according to|research shows|studies indicate|as cited in)\b/i.test(content);
      const hasExamples = /\b(for example|such as|including|specifically)\b/i.test(content);
      // const hasAnalysis = /\b(therefore|however|consequently|as a result)\b/i.test(content);
      // Note: `hasAnalysis` is currently unused here. Reserved for use with
      // `calculateEvaluationLevel(wordCount, hasAnalysis)` if evaluation-level
      // heuristics are applied in the future.
      
      return {
        content_quality: this.calculateConceptualLevel(wordCount, hasCitations),
        authenticity: this.calculateApplicationLevel(wordCount, hasExamples),
        writing_style: this.calculateWritingLevel(wordCount, content)
      };
    } catch (error) {
      logger.error('AI rubric scoring failed:', error);
      // Fallback to average levels
      return {
        content_quality: 'average',
        authenticity: 'average',
        writing_style: 'average'
      };
    }
  }

  /**
   * Generate AI feedback for a submission
   */
  async generateFeedback(content: string, classification: AIClassification, rubric_scores: RubricScore): Promise<string> {
    try {
      // TODO: Replace with real AI API call
      // const response = await fetch(`${MOCK_AI_BASE_URL}/generate-feedback`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ content, classification, rubric_scores })
      // });
      // const result = await response.json();
      // return result.feedback;

      // Mock implementation
      await this.simulateAPICall();
      
      // const wordCount = content.split(/\s+/).length; // Not used in mock feedback generation
      // Count levels to determine overall quality
      const levels = [rubric_scores.content_quality, rubric_scores.authenticity, rubric_scores.writing_style];
      const excellentCount = levels.filter(level => level === 'excellent').length;
      const goodCount = levels.filter(level => level === 'good').length;
      const averageCount = levels.filter(level => level === 'average').length;
      
      let feedback = '';
      
      if (excellentCount >= 2 || (excellentCount >= 1 && goodCount >= 2)) {
        feedback = 'Excellent work! This submission demonstrates strong understanding and clear communication. ';
      } else if (goodCount >= 2 || (goodCount >= 1 && averageCount >= 2)) {
        feedback = 'Good work with room for improvement. Consider adding more specific examples and analysis. ';
      } else {
        feedback = 'This submission needs significant improvement. Focus on developing clearer arguments and providing evidence. ';
      }
      
      if (classification.classification === 'AI') {
        feedback += 'Note: This appears to be AI-generated content. Consider developing more original insights.';
      } else if (classification.classification === 'Hybrid') {
        feedback += 'This shows a mix of human and AI-generated content. Focus on developing your unique voice.';
      } else {
        feedback += 'This demonstrates authentic human thinking and analysis.';
      }
      
      return feedback;
    } catch (error) {
      logger.error('AI feedback generation failed:', error);
      return 'This submission demonstrates good understanding of the topic. Consider adding more specific examples and analysis to strengthen your arguments.';
    }
  }

  /**
   * Evaluate a submission comprehensively using LLM Pipeline
   * Optimized to use single API call instead of multiple sequential calls
   * Includes caching to avoid re-processing identical content
   */
  async evaluateSubmission(content: string, domain: string = 'Accounting', prompt: string = '', rubric?: unknown): Promise<AIEvaluation> {
    try {
      // Create cache key based on content hash and parameters
      const contentHash = this.createContentHash(content, domain, prompt, rubric);
      
      // Check cache first
      const cachedResult = this.evaluationCache.get(contentHash);
      if (cachedResult) {
        logger.info(`Using cached evaluation result for content hash: ${contentHash.substring(0, 8)}...`);
        return cachedResult;
      }

      logger.info(`Starting comprehensive evaluation for domain: ${domain}`);
      const startTime = Date.now();

      // Prepare LLM request
      const llmRequest: LLMEvalRequest = {
        domain: domain,
        prompt: prompt || 'Evaluate this student submission comprehensively',
        rubric: rubric ? llmPipelineService.convertRubricToLLMFormat(rubric) : {
          rubric_id: 'default_rubric',
          criteria: [
            { criterion_id: 'content_quality', name: 'Content Quality', description: 'Overall quality of content' },
            { criterion_id: 'authenticity', name: 'Authenticity', description: 'Likelihood of human authorship' },
            { criterion_id: 'writing_style', name: 'Writing Style', description: 'Consistency and naturalness of writing' }
          ]
        },
        submission: content
      };

      // Single comprehensive evaluation call - much faster than multiple calls
      const llmResponse: LLMEvaluationResponse = await llmPipelineService.evaluateSubmission(llmRequest);
      
      const processingTime = Date.now() - startTime;
      logger.info(`Comprehensive evaluation completed in ${processingTime}ms`);
      
      // Convert to AAIE format
      const converted = llmPipelineService.convertLLMResponseToAAIE(llmResponse) as Record<string, unknown>;

      // Safely extract classification and rubric_scores without `any`
      const convClass = converted.classification as Record<string, unknown> | undefined;
      const extractedClassification = convClass && typeof convClass.classification === 'string'
        ? { classification: String(convClass.classification) as AIClassification['classification'], confidence: Number(convClass.confidence) || 0 }
        : { classification: 'Human' as AIClassification['classification'], confidence: 0 };

      const convRubric = converted.rubric_scores as unknown;
      const rubricScores: RubricScore = (convRubric && typeof convRubric === 'object' &&
        typeof (convRubric as Record<string, unknown>).content_quality === 'string' &&
        typeof (convRubric as Record<string, unknown>).authenticity === 'string' &&
        typeof (convRubric as Record<string, unknown>).writing_style === 'string')
        ? (convRubric as RubricScore)
        : { content_quality: 'average', authenticity: 'average', writing_style: 'average' };

      const aiEval: AIEvaluation = {
        classification: extractedClassification as AIClassification,
        rubric_scores: rubricScores,
        ai_feedback: String(converted.ai_feedback ?? '')
      };

      // Cache the result
      this.evaluationCache.set(contentHash, aiEval);

      // Clean up old cache entries periodically
      this.cleanupCache();

      return aiEval;

    } catch (error) {
      logger.error('LLM Pipeline evaluation failed:', error);
      throw error; // Don't fall back to hardcoded values
    }
  }

  /**
   * Evaluate submission with specific domain and rubric
   */
  async evaluateSubmissionWithRubric(content: string, domain: string, assignmentPrompt: string, rubric: unknown): Promise<AIEvaluation> {
    return this.evaluateSubmission(content, domain, assignmentPrompt, rubric);
  }

  /**
   * Get classification only using LLM pipeline
   */
  async classifySubmissionWithLLM(content: string, domain: string = 'Accounting'): Promise<AIClassification> {
    try {
      // Always use LLM pipeline - removed health check fallback

      const llmRequest: LLMEvalRequest = {
        domain: domain,
        prompt: 'Classify this submission as AI-generated, human-written, or hybrid',
        rubric: {
          rubric_id: 'classification_only',
          criteria: []
        },
        submission: content
      };

      const response = await llmPipelineService.classifySubmission(llmRequest);
      return {
        classification: response.label,
        confidence: response.confidence // Use the actual confidence from LLM pipeline
      };
    } catch (error) {
      logger.error('LLM classification failed:', error);
      // Propagate error so the higher-level `classifySubmission` can handle fallback.
      throw error;
    }
  }

  /**
   * Fallback evaluation when LLM pipeline is unavailable
   */
  private async fallbackEvaluation(content: string): Promise<AIEvaluation> {
    logger.info('Using fallback evaluation');
    
    // Use existing mock implementation as fallback
    const [classification, rubric_scores, feedback] = await Promise.all([
      this.classifySubmission(content),
      this.scoreRubric(content),
      this.generateFeedback(content, { classification: 'Human', confidence: 0.8 }, { content_quality: 'average', authenticity: 'average', writing_style: 'average' })
    ]);
    // `feedback` is retained for traceability if we later need the initial
    // generated feedback; mark as used to satisfy linters until then.
    void feedback;
    
    const finalFeedback = await this.generateFeedback(content, classification, rubric_scores);
    
    return {
      classification,
      rubric_scores,
      ai_feedback: finalFeedback
    };
  }

  private async simulateAPICall(): Promise<void> {
    // Simulate API latency
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));
  }

  private calculateConceptualLevel(wordCount: number, hasCitations: boolean): 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent' {
    let score = 2; // Base score
    if (wordCount > 100) score += 1;
    if (hasCitations) score += 1;
    if (wordCount > 200) score += 1;
    const finalScore = Math.min(4, Math.max(1, score));
    
    if (finalScore >= 4) return 'excellent';
    if (finalScore >= 3) return 'good';
    if (finalScore >= 2) return 'average';
    return 'needs_improvement';
  }

  private calculateApplicationLevel(wordCount: number, hasExamples: boolean): 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent' {
    let score = 2; // Base score
    if (hasExamples) score += 1;
    if (wordCount > 150) score += 1;
    if (wordCount > 300) score += 1;
    const finalScore = Math.min(4, Math.max(1, score));
    
    if (finalScore >= 4) return 'excellent';
    if (finalScore >= 3) return 'good';
    if (finalScore >= 2) return 'average';
    return 'needs_improvement';
  }

  private calculateEvaluationLevel(wordCount: number, hasAnalysis: boolean): 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent' {
    let score = 2; // Base score
    if (hasAnalysis) score += 1;
    if (wordCount > 120) score += 1;
    if (wordCount > 250) score += 1;
    const finalScore = Math.min(4, Math.max(1, score));
    
    if (finalScore >= 4) return 'excellent';
    if (finalScore >= 3) return 'good';
    if (finalScore >= 2) return 'average';
    return 'needs_improvement';
  }

  private calculateWritingLevel(wordCount: number, content: string): 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent' {
    let score = 2; // Base score
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgSentenceLength = sentences.length > 0 ? wordCount / sentences.length : 0;
    
    if (avgSentenceLength > 10 && avgSentenceLength < 25) score += 1;
    if (wordCount > 100) score += 1;
    if (content.includes('.') && content.includes(',')) score += 1;
    
    const finalScore = Math.min(4, Math.max(1, score));
    
    if (finalScore >= 4) return 'excellent';
    if (finalScore >= 3) return 'good';
    if (finalScore >= 2) return 'average';
    return 'needs_improvement';
  }

  /**
   * Evaluate a single criterion using LLM
   */
  async evaluateCriterion(prompt: string): Promise<{ score: number; level: string; reasoning: string; evidence: string[]; suggestions: string[] }> {
    try {
      // `prompt` is currently unused in the mock implementation. Keep the
      // parameter in the signature for API compatibility and mark it as used
      // to satisfy linters; in production this prompt will be forwarded to the LLM.
      void prompt;
      // TODO: Replace with real LLM API call
      // For now, return mock evaluation
      await this.simulateAPICall();
      
      // Mock response - in real implementation, this would call the LLM API
      return {
        score: 3 + Math.floor(Math.random() * 2), // 3-4
        level: ['average', 'good'][Math.floor(Math.random() * 2)],
        reasoning: 'The student demonstrates understanding of the key concepts with room for improvement.',
        evidence: ['Example from submission', 'Another example'],
        suggestions: ['Provide more specific examples', 'Expand on key concepts']
      };
    } catch (error) {
      logger.error('Criterion evaluation failed:', error);
      return {
        score: 3,
        level: 'average',
        reasoning: 'Evaluation failed, assigned average score',
        evidence: [],
        suggestions: ['Please review this criterion manually']
      };
    }
  }

  /**
   * Generate combined analysis
   */
  async generateCombinedAnalysis(prompt: string): Promise<{ strengths: string[]; weaknesses: string[]; improvement_areas: string[]; next_steps: string[] }> {
    try {
      // `prompt` is unused in the mock; mark as used so linters don't complain.
      // In production this will be sent to the LLM pipeline.
      void prompt;
      // TODO: Replace with real LLM API call
      await this.simulateAPICall();
      
      // Mock response
      return {
        strengths: ['Good understanding of basic concepts', 'Clear writing style'],
        weaknesses: ['Limited depth of analysis', 'Few specific examples'],
        improvement_areas: ['Critical thinking', 'Evidence-based arguments'],
        next_steps: ['Review rubric criteria', 'Practice with more examples', 'Seek feedback from instructor']
      };
    } catch (error) {
      logger.error('Combined analysis failed:', error);
      return {
        strengths: ['Submitted on time'],
        weaknesses: ['Analysis incomplete'],
        improvement_areas: ['Overall understanding'],
        next_steps: ['Review assignment requirements']
      };
    }
  }

  /**
   * Generate rubric-based feedback
   */
  async generateRubricFeedback(content: string, rubric: unknown, scores: unknown, overallLevel?: string, prompt?: string): Promise<string> {
    try {
      // TODO: Replace with real LLM API call
      if (prompt) {
        // In a real implementation the prompt would be sent to the LLM pipeline
        logger.debug('Using prompt for feedback generation:', prompt.substring(0, 200));
      }
      await this.simulateAPICall();

      // Attempt to derive a numeric overall score from available structure
      const scoreEntries = Object.values((scores as Record<string, unknown>) || {});
      type ScoreEntry = { score?: number; level?: string };
      let overallScore = 0;
      if (scoreEntries.length === 0) {
        overallScore = 0;
      } else if (scoreEntries.every(se => typeof (se as ScoreEntry).score === 'number')) {
        overallScore = (scoreEntries as ScoreEntry[]).reduce((sum, s) => sum + (s.score || 0), 0) / scoreEntries.length;
      } else if (scoreEntries.every(se => typeof (se as ScoreEntry).level === 'string')) {
        const mapLevel = (lvl: string): number => {
          switch (lvl) {
            case 'excellent': return 5;
            case 'good': return 4;
            case 'average': return 3;
            case 'needs_improvement': return 2;
            case 'poor': return 1;
            default: return 3;
          }
        };
        overallScore = (scoreEntries as ScoreEntry[]).reduce((sum, s) => sum + mapLevel(String(s.level)), 0) / scoreEntries.length;
      } else {
        overallScore = (scoreEntries as ScoreEntry[]).reduce((sum, s) => sum + (s.score || 0), 0) / scoreEntries.length;
      }

      // Use overallLevel hint if provided to influence final message
      const levelHint = overallLevel ? ` Overall level: ${overallLevel}.` : '';

      if (overallScore >= 4.5) {
        return `Excellent work! Your submission demonstrates strong understanding of the key concepts. You've provided clear analysis and good examples.${levelHint}`;
      } if (overallScore >= 3.5) {
        return `Good work! You show solid understanding of the main concepts. Your analysis is clear and well-structured. To improve, try to provide more specific examples and deepen your critical analysis of the topic.${levelHint}`;
      } if (overallScore >= 2.5) {
        return `Your submission shows basic understanding of the concepts. You're on the right track, but there's room for improvement. Focus on providing more detailed explanations and specific examples to support your points.${levelHint}`;
      }

      return `Your submission needs more development. While you've made a start, consider reviewing the assignment requirements and rubric criteria. Focus on demonstrating clearer understanding of the key concepts and providing more substantial analysis.${levelHint}`;
    } catch (error) {
      logger.error('Feedback generation failed:', error);
      return 'Feedback generation is temporarily unavailable. Please review the rubric scores for guidance.';
    }
  }

  /**
   * Create a hash for content caching
   */
  private createContentHash(content: string, domain: string, prompt: string, rubric?: unknown): string {
    // Simple hash function for caching - no external dependencies
    const contentToHash = JSON.stringify({
      content: content.substring(0, 1000), // Use first 1000 chars for hash
      domain,
      prompt,
      rubric: rubric ? JSON.stringify(rubric) : 'default'
    });
    
    // Simple hash implementation
    let hash = 0;
    for (let i = 0; i < contentToHash.length; i++) {
      const char = contentToHash.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16);
  }

  /**
   * Clean up old cache entries
   */
  private cleanupCache(): void {
    // Simple cleanup - remove entries older than cacheTimeout
    // In production, you might want to use a more sophisticated cache with TTL
    if (this.evaluationCache.size > 100) { // Limit cache size
      const entries = Array.from(this.evaluationCache.entries());
      this.evaluationCache.clear();
      // Keep only the most recent 50 entries
      entries.slice(-50).forEach(([key, value]: [string, AIEvaluation]): void => {
        this.evaluationCache.set(key, value);
      });
    }
  }
}

// Export singleton instance
export const aiService = AIService.getInstance(); 