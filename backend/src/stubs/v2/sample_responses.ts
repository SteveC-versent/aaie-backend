import { LLMEvaluationResponse } from '../../services/llm-pipeline-service-v2.js';

export function getEvaluation(_submission: unknown, _assignment: unknown): LLMEvaluationResponse {
  // mark parameters as used to satisfy lint rules
  void _submission;
  void _assignment;
  return [{
      "index": 1,
      "quality": null,
      "authorship": null,
      "criterion_scores": {
        "Impact Analysis": 2
      },
      "criterion_feedback": {
        "Impact Analysis": "The submission provides a very surface-level overview, identifying potential benefits without offering any detailed analysis of how blockchain impacts financial reporting or specific areas within it."
      },
      "weighted_score_percent": 20,
      "feedback": "═════════════════════════════════════════════════════════\nEDUCATOR FEEDBACK & ACTIONABLE INSIGHTS\n═════════════════════════════════════════════════════════\nThe submission correctly identifies key potential benefits of blockchain, such as immutable records, real-time verification, enhanced transparency, and fraud reduction in financial reporting. However, the analysis is extremely brief and surface-level, lacking the depth required to fully address the prompt. To improve, future work should elaborate on *how* these impacts manifest, provide specific examples within financial reporting processes, discuss challenges, and explore various facets of financial reporting affected. This would demonstrate a more comprehensive and critical understanding of the topic."
    }] as LLMEvaluationResponse;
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
