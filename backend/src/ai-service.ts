// AI Service - Mock implementation that can be replaced with real AI API later

export interface AIClassification {
  classification: 'Human' | 'AI' | 'Hybrid';
  confidence: number;
}

export interface RubricScore {
  conceptual: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
  application: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
  evaluation: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
  writing: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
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
  
  private constructor() {}
  
  public static getInstance(): AIService {
    if (!AIService.instance) {
      AIService.instance = new AIService();
    }
    return AIService.instance;
  }

  /**
   * Classify if a submission was written by human, AI, or hybrid
   */
  async classifySubmission(content: string): Promise<AIClassification> {
    try {
      // TODO: Replace with real AI API call
      // const response = await fetch(`${MOCK_AI_BASE_URL}/classify`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ content })
      // });
      // return await response.json();

      // Mock implementation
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
    } catch (error) {
      console.error('AI classification failed:', error);
      // Fallback to random classification
      const classifications: ('Human' | 'AI' | 'Hybrid')[] = ['Human', 'AI', 'Hybrid'];
      return {
        classification: classifications[Math.floor(Math.random() * classifications.length)],
        confidence: 0.5 + Math.random() * 0.3
      };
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
        conceptual: this.calculateConceptualLevel(wordCount, hasCitations),
        application: this.calculateApplicationLevel(wordCount, hasExamples),
        evaluation: this.calculateEvaluationLevel(wordCount, hasAnalysis),
        writing: this.calculateWritingLevel(wordCount, content)
      };
    } catch (error) {
      console.error('AI rubric scoring failed:', error);
      // Fallback to average levels
      return {
        conceptual: 'average',
        application: 'average',
        evaluation: 'average',
        writing: 'average'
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
      const levels = [rubric_scores.conceptual, rubric_scores.application, rubric_scores.evaluation, rubric_scores.writing];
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
   * Evaluate a submission comprehensively
   */
  async evaluateSubmission(content: string): Promise<AIEvaluation> {
    try {
      // TODO: Replace with real AI API call for comprehensive evaluation
      // const response = await fetch(`${MOCK_AI_BASE_URL}/evaluate`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ content })
      // });
      // return await response.json();

      // Mock implementation - run all evaluations
      const [classification, rubric_scores, feedback] = await Promise.all([
        this.classifySubmission(content),
        this.scoreRubric(content),
        this.generateFeedback(content, { classification: 'Human', confidence: 0.8 }, { conceptual: 'average', application: 'average', evaluation: 'average', writing: 'average' })
      ]);
      
      // Generate final feedback with actual classification and scores
      const finalFeedback = await this.generateFeedback(content, classification, rubric_scores);
      
      return {
        classification,
        rubric_scores,
        ai_feedback: finalFeedback
      };
    } catch (error) {
      console.error('AI evaluation failed:', error);
      // Fallback evaluation
      return {
        classification: { classification: 'Human', confidence: 0.7 },
        rubric_scores: { conceptual: 'average', application: 'average', evaluation: 'average', writing: 'average' },
        ai_feedback: 'This submission demonstrates good understanding of the topic. Consider adding more specific examples and analysis.'
      };
    }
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
}

// Export singleton instance
export const aiService = AIService.getInstance(); 