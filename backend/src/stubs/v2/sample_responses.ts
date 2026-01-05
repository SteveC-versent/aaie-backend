import { LLMEvaluationResponse } from '../../services/llm-pipeline-service.js';

export function getEvaluation(_submission: unknown, _assignment: unknown): LLMEvaluationResponse {
  // mark parameters as used to satisfy lint rules
  void _submission;
  void _assignment;
  return {
    classification: { label: 'Human', confidence: 0.92 },
    rubric_scores: {
      scores: [
        { criterion_id: 'c1', name: 'Conceptual Understanding', rating: 'good' },
        { criterion_id: 'c2', name: 'Application', rating: 'average' }
      ]
    },
    feedback: {
      overall_grade: 'Good',
      reasoning: 'Solid understanding with room to improve practical examples.',
      criteria: [
        { criterion_id: 'c1', reasoning: 'Clear explanations', rating: 'good' },
        { criterion_id: 'c2', reasoning: 'Limited real-world examples', rating: 'average' }
      ],
      strengths: 'Clear structure, coherent arguments',
      weaknesses: 'Examples could be deeper',
      improvement_tips: 'Provide more case studies and link to theory.'
    }
  } as LLMEvaluationResponse;
}

export function getRcProfile(_submission: unknown, _assignment: unknown): Record<string, unknown> {
  // mark parameters as used to satisfy lint rules
  void _submission;
  void _assignment;
  return {
    chatlog_id: 'rc_stub_0001',
    profile_generated_at: new Date().toISOString(),
    scores: {
      critical_thinking_score: 0.78,
      problem_solving_score: 0.65,
      engagement_score: 0.82
    },
    ai_use_pattern: 'reviser',
    process_notes: 'Student used AI for polishing but retained original argument structure.',
    indicator_metrics: {
      critical_thinking: { explanation_prompts: 2, verification_prompts: 1 },
      problem_solving: { decomposition_prompts: 1, iterative_revision_count: 2 },
      engagement: { student_token_ratio: 0.6, student_turn_count: 12 }
    },
    explainability_evidence: { confidence: 0.85, evidence: ['Excerpt 1', 'Excerpt 2'] }
  } as Record<string, unknown>;
}

export default { getEvaluation, getRcProfile };
