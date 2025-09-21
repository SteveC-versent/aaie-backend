// AI Service - Integration with LLM Pipeline

import { llmPipelineService, LLMEvalRequest, LLMEvaluationResponse } from './services/llm-pipeline-service.js';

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
const MOCK_AI_BASE_URL = process.env.AI_SERVICE_URL || 'https://api.ai-service.com';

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
      console.error('LLM classification failed, using fallback:', error);
      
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
      const hasAnalysis = /\b(therefore|however|consequently|as a result)\b/i.test(content);
      
      return {
        content_quality: this.calculateConceptualLevel(wordCount, hasCitations),
        authenticity: this.calculateApplicationLevel(wordCount, hasExamples),
        writing_style: this.calculateWritingLevel(wordCount, content)
      };
    } catch (error) {
      console.error('AI rubric scoring failed:', error);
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
      
      const wordCount = content.split(/\s+/).length;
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
      console.error('AI feedback generation failed:', error);
      return 'This submission demonstrates good understanding of the topic. Consider adding more specific examples and analysis to strengthen your arguments.';
    }
  }

  /**
   * Evaluate a submission comprehensively using LLM Pipeline
   * Optimized to use single API call instead of multiple sequential calls
   * Includes caching to avoid re-processing identical content
   */
  async evaluateSubmission(content: string, domain: string = 'Accounting', prompt: string = '', rubric?: any): Promise<AIEvaluation> {
    try {
      // Create cache key based on content hash and parameters
      const contentHash = this.createContentHash(content, domain, prompt, rubric);
      
      // Check cache first
      const cachedResult = this.evaluationCache.get(contentHash);
      if (cachedResult) {
        console.log(`Using cached evaluation result for content hash: ${contentHash.substring(0, 8)}...`);
        return cachedResult;
      }

      console.log(`Starting comprehensive evaluation for domain: ${domain}`);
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
      const llmResponse = await llmPipelineService.evaluateSubmission(llmRequest);
      
      const processingTime = Date.now() - startTime;
      console.log(`Comprehensive evaluation completed in ${processingTime}ms`);
      
      // Convert to AAIE format
      const result = llmPipelineService.convertLLMResponseToAAIE(llmResponse);
      
      // Cache the result
      this.evaluationCache.set(contentHash, result);
      
      // Clean up old cache entries periodically
      this.cleanupCache();
      
      return result;

    } catch (error) {
      console.error('LLM Pipeline evaluation failed:', error);
      throw error; // Don't fall back to hardcoded values
    }
  }

  /**
   * Evaluate submission with specific domain and rubric
   */
  async evaluateSubmissionWithRubric(content: string, domain: string, assignmentPrompt: string, rubric: any): Promise<AIEvaluation> {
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
      console.error('LLM classification failed:', error);
      return this.classifySubmission(content);
    }
  }

  /**
   * Fallback evaluation when LLM pipeline is unavailable
   */
  private async fallbackEvaluation(content: string): Promise<AIEvaluation> {
    console.log('Using fallback evaluation');
    
    // Use existing mock implementation as fallback
    const [classification, rubric_scores, feedback] = await Promise.all([
      this.classifySubmission(content),
      this.scoreRubric(content),
      this.generateFeedback(content, { classification: 'Human', confidence: 0.8 }, { content_quality: 'average', authenticity: 'average', writing_style: 'average' })
    ]);
    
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
  async evaluateCriterion(prompt: string): Promise<any> {
    try {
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
      console.error('Criterion evaluation failed:', error);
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
  async generateCombinedAnalysis(prompt: string): Promise<any> {
    try {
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
      console.error('Combined analysis failed:', error);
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
  async generateRubricFeedback(content: string, rubric: any, scores: any): Promise<string> {
    try {
      // TODO: Replace with real LLM API call
      await this.simulateAPICall();
      
      // Mock feedback generation
      const overallScore = Object.values(scores).reduce((sum: number, score: any) => sum + score.score, 0) / Object.keys(scores).length;
      
      if (overallScore >= 4) {
        return "Excellent work! Your submission demonstrates strong understanding of the key concepts. You've provided clear analysis and good examples. To reach the next level, consider adding more critical evaluation and connecting your ideas more explicitly.";
      } else if (overallScore >= 3) {
        return "Good work! You show solid understanding of the main concepts. Your analysis is clear and well-structured. To improve, try to provide more specific examples and deepen your critical analysis of the topic.";
      } else if (overallScore >= 2) {
        return "Your submission shows basic understanding of the concepts. You're on the right track, but there's room for improvement. Focus on providing more detailed explanations and specific examples to support your points.";
      } else {
        return "Your submission needs more development. While you've made a start, consider reviewing the assignment requirements and rubric criteria. Focus on demonstrating clearer understanding of the key concepts and providing more substantial analysis.";
      }
    } catch (error) {
      console.error('Feedback generation failed:', error);
      return 'Feedback generation is temporarily unavailable. Please review the rubric scores for guidance.';
    }
  }

  /**
   * Create a hash for content caching
   */
  private createContentHash(content: string, domain: string, prompt: string, rubric?: any): string {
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
      entries.slice(-50).forEach(([key, value]) => {
        this.evaluationCache.set(key, value);
      });
    }
  }
}

// Export singleton instance
export const aiService = AIService.getInstance(); 