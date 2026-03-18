import { Assignment, AssignmentDocument } from '../models/v1/Assignment.js';
import { AIService } from '../ai-service.js';
import logger from '../utils/logger.js';

type Criterion = {
  criterion_id?: string;
  id?: string;
  name?: string;
  description?: string;
  performance_descriptors?: Record<string, unknown>;
};

type CriterionEvaluation = {
  level: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
  reasoning: string;
  evidence: string[];
  suggestions: string[];
};

type CombinedAnalysis = {
  strengths: string[];
  weaknesses: string[];
  improvement_areas: string[];
  next_steps: string[];
};

export interface RubricEvaluationResult {
  assignment_id: string;
  domain: string;
  rubric_id: string;
  criterion_scores: {
    [criterion_id: string]: {
      level: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
      reasoning: string;
      evidence: string[];
      suggestions: string[];
    };
  };
  overall_level: 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent';
  rubric_feedback: string;
  llm_classification: {
    classification: 'AI' | 'Human' | 'Hybrid';
    confidence: number;
    reasoning: string;
  };
  combined_analysis: {
    strengths: string[];
    weaknesses: string[];
    improvement_areas: string[];
    next_steps: string[];
  };
}

export class RubricEvaluationService {
  private aiService: AIService;

  constructor() {
    this.aiService = AIService.getInstance();
  }

  /**
   * Evaluate a submission against a specific rubric
   */
  async evaluateSubmission(
    submission: string,
    assignment: AssignmentDocument,
    studentId: string
  ): Promise<RubricEvaluationResult> {
    try {
      if (studentId) {
        logger.info(`Evaluating submission for student: ${studentId}`);
      }
      // Step 1: Evaluate against rubric criteria
      const rubricScores = await this.evaluateRubricCriteria(submission, assignment);
      
      // Step 2: Get LLM classification using real LLM pipeline
      const llmClassification = await this.aiService.classifySubmission(submission, assignment.domain || '');
      
      // Step 3: Generate combined analysis
      const combinedAnalysis = await this.generateCombinedAnalysis(
        submission,
        assignment,
        rubricScores,
        llmClassification
      );

      // Step 4: Calculate overall level from criterion levels
      const overallLevel = this.calculateOverallLevel(rubricScores);

      // Step 5: Generate rubric-based feedback
      const rubricFeedback = await this.generateRubricFeedback(
        submission,
        assignment,
        rubricScores,
        overallLevel
      );

      return {
        assignment_id: assignment._id?.toString() || '',
        domain: assignment.domain || '',
        rubric_id: assignment.rubric?.rubric_id || '',
        criterion_scores: rubricScores,
        overall_level: overallLevel,
        rubric_feedback: rubricFeedback,
        llm_classification: {
          classification: llmClassification.classification,
          confidence: llmClassification.confidence,
          reasoning: `Based on writing style analysis, this submission shows characteristics of ${llmClassification.classification} writing with ${Math.round(llmClassification.confidence * 100)}% confidence.`
        },
        combined_analysis: combinedAnalysis
      };
    } catch (error) {
      logger.error('Rubric evaluation failed:', error);
      throw new Error(`Failed to evaluate submission: ${error}`);
    }
  }

  /**
   * Evaluate submission against each rubric criterion
   */
  private async evaluateRubricCriteria(
    submission: string,
    assignment: AssignmentDocument
  ): Promise<Record<string, CriterionEvaluation>> {
    const scores: Record<string, CriterionEvaluation> = {};

    const criteria = Array.isArray(assignment.rubric?.criteria) ? assignment.rubric!.criteria as unknown[] : [];
    for (const criterionRaw of criteria) {
      const criterion = (criterionRaw && typeof criterionRaw === 'object') ? (criterionRaw as Record<string, unknown>) : {};
      const criterionId = String(criterion.criterion_id ?? criterion.id ?? criterion.name ?? 'unknown');
      try {
        const criterionEvaluation = await this.evaluateCriterion(
          submission,
          criterion as Criterion,
          assignment.domain || ''
        );
        scores[criterionId] = criterionEvaluation;
      } catch (error) {
        logger.error(`Failed to evaluate criterion ${criterionId}:`, error);
        // Fallback to average level
        scores[criterionId] = {
          level: 'average',
          reasoning: 'Evaluation failed, assigned average level',
          evidence: [],
          suggestions: ['Please review this criterion manually']
        };
      }
    }

    return scores;
  }

  /**
   * Evaluate a single criterion using LLM
   */
  private async evaluateCriterion(
    submission: string,
    criterion: Criterion,
    domain: string
  ): Promise<CriterionEvaluation> {
    const prompt = this.buildCriterionPrompt(submission, criterion, domain || '');

    // Use LLM to evaluate the criterion
    const response = await this.aiService.evaluateCriterion(prompt);

    return {
      level: response.level,
      reasoning: response.reasoning,
      evidence: response.evidence,
      suggestions: response.suggestions
    } as CriterionEvaluation;
  }

  /**
   * Build prompt for criterion evaluation
   */
  private buildCriterionPrompt(submission: string, criterion: Criterion, domain: string): string {
    const perf = criterion.performance_descriptors ?? {};
    return `You are an expert educator evaluating a student submission in the domain of ${domain}.

CRITERION: ${String(criterion.name ?? '')}
DESCRIPTION: ${String(criterion.description ?? '')}

PERFORMANCE LEVELS:
- Excellent: ${String(perf.excellent ?? '')}
- Good: ${String(perf.good ?? '')}
- Average: ${String(perf.average ?? '')}
- Needs Improvement: ${String(perf.needs_improvement ?? '')}
- Poor: ${String(perf.poor ?? '')}

STUDENT SUBMISSION:
${submission}

Please evaluate this submission against the criterion and provide:
1. Level (poor/needs_improvement/average/good/excellent)
2. Reasoning (why this level was assigned)
3. Evidence (specific examples from the submission)
4. Suggestions (how to improve to the next level)

Respond in JSON format:
{
  "level": "good",
  "reasoning": "The student demonstrates...",
  "evidence": ["Example 1", "Example 2"],
  "suggestions": ["Suggestion 1", "Suggestion 2"]
}`;
  }

  /**
   * Generate combined analysis using both rubric and LLM insights
   */
  private async generateCombinedAnalysis(
    submission: string,
    assignment: AssignmentDocument,
    rubricScores: Record<string, CriterionEvaluation>,
    llmClassification: { classification: string; confidence: number }
  ): Promise<CombinedAnalysis> {
    const prompt = `Analyze this student submission combining rubric evaluation and AI detection insights.

DOMAIN: ${assignment.domain || ''}
SUBMISSION: ${submission}

RUBRIC SCORES:
${Object.entries(rubricScores).map(([id, score]: [string, CriterionEvaluation]) => `- ${id}: ${score.level}`).join('\n')}

AI CLASSIFICATION: ${llmClassification.classification} (${Math.round(llmClassification.confidence * 100)}% confidence)

Provide a comprehensive analysis including:
1. Key strengths
2. Areas for improvement
3. Specific improvement recommendations
4. Next steps for the student

Respond in JSON format:
{
  "strengths": ["Strength 1", "Strength 2"],
  "weaknesses": ["Weakness 1", "Weakness 2"],
  "improvement_areas": ["Area 1", "Area 2"],
  "next_steps": ["Step 1", "Step 2"]
}`;

    // Use LLM to generate combined analysis
    const response = await this.aiService.generateCombinedAnalysis(prompt);
    return response as CombinedAnalysis;
  }

  /**
   * Generate rubric-based feedback
   */
  private async generateRubricFeedback(
    submission: string,
    assignment: AssignmentDocument,
    rubricScores: Record<string, CriterionEvaluation>,
    overallLevel: string
  ): Promise<string> {
    // Prompt template (kept as active string to pass to AI service)
    const prompt = `Generate personalized feedback for a student submission based on rubric evaluation.

DOMAIN: ${assignment.domain || ''}
OVERALL LEVEL: ${overallLevel}

RUBRIC EVALUATION:
${Object.entries(rubricScores).map(([id, score]) => `- ${id}: ${score.level} - ${score.reasoning}`).join('\n')}

Provide encouraging, specific, and actionable feedback that:
1. Acknowledges strengths
2. Identifies specific areas for improvement
3. Provides concrete suggestions
4. Motivates the student to improve

Keep the tone supportive and constructive.`;

    // Use LLM to generate feedback (pass overallLevel and prompt for richer output)
    const response = await this.aiService.generateRubricFeedback(submission, assignment.rubric || {}, rubricScores, overallLevel, prompt);
    return response;
  }

  /**
   * Calculate overall level from criterion levels
   */
  private calculateOverallLevel(rubricScores: Record<string, CriterionEvaluation>): 'poor' | 'needs_improvement' | 'average' | 'good' | 'excellent' {
    const levels = Object.values(rubricScores).map((score) => score.level);
    
    // Count occurrences of each level
    const levelCounts = {
      excellent: levels.filter((level: string) => level === 'excellent').length,
      good: levels.filter((level: string) => level === 'good').length,
      average: levels.filter((level: string) => level === 'average').length,
      needs_improvement: levels.filter((level: string) => level === 'needs_improvement').length,
      poor: levels.filter((level: string) => level === 'poor').length
    };
    
    // Determine overall level based on majority or highest level achieved
    if (levelCounts.excellent > 0) return 'excellent';
    if (levelCounts.good > 0) return 'good';
    if (levelCounts.average > 0) return 'average';
    if (levelCounts.needs_improvement > 0) return 'needs_improvement';
    return 'poor';
  }

  /**
   * Get available rubrics by domain
   */
  async getAvailableRubrics(): Promise<{ domain: string; rubric_id: string; criteria_count: number }[]> {
    try {
      const assignments = await Assignment.find({ isActive: true });
      return assignments.map(assignment => ({
        domain: assignment.domain || '',
        rubric_id: assignment.rubric?.rubric_id || '',
        criteria_count: assignment.rubric?.criteria?.length || 0
      }));
    } catch (error) {
      logger.error('Failed to get available rubrics:', error);
      return [];
    }
  }

  /**
   * Get rubric by domain
   */
  async getRubricByDomain(domain: string): Promise<AssignmentDocument | null> {
    try {
      return await Assignment.findOne({ domain, isActive: true });
    } catch (error) {
      logger.error(`Failed to get rubric for domain ${domain}:`, error);
      return null;
    }
  }

  /**
   * Get assignment by ID
   */
  async getAssignmentById(assignmentId: string): Promise<AssignmentDocument | null> {
    try {
      return await Assignment.findById(assignmentId);
    } catch (error) {
      logger.error(`Failed to get assignment by ID ${assignmentId}:`, error);
      return null;
    }
  }
}
