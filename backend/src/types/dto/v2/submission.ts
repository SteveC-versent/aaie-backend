import { z } from 'zod';

// ISO date string validator
const ISODateString = z.string().refine((s) => !Number.isNaN(Date.parse(s)), { message: 'invalid ISO date string' });

export const ChatLogEntrySchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  message: z.string().min(1)
});

export const SubmissionCreateSchema = z.object({
  student_id: z.string().min(1),
  student_name: z.string().optional(),
  final_submission: z.string().min(1),
  chatlog_id: z.string().optional(),
  chat_log: z.array(ChatLogEntrySchema).optional()
});

export const EvaluationItemSchema = z.object({
  index: z.number().int().nonnegative(),
  quality: z.string().nullable(),
  authorship: z.string().nullable(),
  criterion_scores: z.record(z.number()),
  criterion_feedback: z.record(z.string()),
  weighted_score_percent: z.number().min(0).max(100),
  feedback: z.string()
});

// RC Profile related schemas (based on OpenAPI)
export const EvidenceBlockSchema = z.object({
  confidence: z.number().optional(),
  evidence: z.array(z.string()).optional()
});

export const RCExplainabilitySchema = z.object({
  critical_thinking: EvidenceBlockSchema.optional(),
  problem_solving: EvidenceBlockSchema.optional(),
  engagement: EvidenceBlockSchema.optional(),
  ai_use_pattern: EvidenceBlockSchema.optional()
});

export const RCIndicatorMetricsSchema = z.object({
  critical_thinking: z.object({
    explanation_prompts: z.number().int().optional(),
    verification_prompts: z.number().int().optional(),
    comparison_prompts: z.number().int().optional(),
    evidence_prompts: z.number().int().optional()
  }).optional(),
  problem_solving: z.object({
    decomposition_prompts: z.number().int().optional(),
    iterative_revision_count: z.number().int().optional(),
    self_proposed_content_turns: z.number().int().optional(),
    feedback_uptake_events: z.number().int().optional()
  }).optional(),
  engagement: z.object({
    student_token_ratio: z.number().optional(),
    student_turn_count: z.number().int().optional(),
    distinct_episode_types: z.number().int().optional(),
    session_time_minutes: z.number().optional()
  }).optional(),
  prompt_type_distribution: z.object({
    understand_prompt: z.number().int().optional(),
    plan_structure: z.number().int().optional(),
    generate_content: z.number().int().optional(),
    revise_content: z.number().int().optional(),
    polish_language: z.number().int().optional(),
    check_quality: z.number().int().optional()
  }).optional()
}).optional();

export const RCScoresSchema = z.object({
  critical_thinking_score: z.number().optional(),
  problem_solving_score: z.number().optional(),
  engagement_score: z.number().optional()
}).optional();

export const RcProfileSchema = z.object({
  chatlog_id: z.string().optional(),
  profile_generated_at: ISODateString.optional(),
  scores: RCScoresSchema,
  ai_use_pattern: z.enum(['generator_only', 'reviser', 'planner_checker', 'mixed']).optional(),
  process_notes: z.string().optional(),
  indicator_metrics: RCIndicatorMetricsSchema,
  explainability_evidence: RCExplainabilitySchema
}).optional();

// Aliases exported for convenience
export const EvaluationResponseSchema = z.array(EvaluationItemSchema);
export const RcProfileResponseSchema = RcProfileSchema;

export const SubmissionV2ResponseSchema = z.object({
  id: z.string(),
  student_id: z.string().optional(),
  student_name: z.string().optional(),
  submitted_at: ISODateString.optional(),
  assignment_id: z.string().optional(),
  assignment_title: z.string().optional(),
  assignment_unit: z.string().optional(),
  status: z.string().optional(),
  educator_notes: z.string().nullable().optional(),
  final_submission: z.string().optional(),
  chat_log: z.array(ChatLogEntrySchema).nullable().optional(),
  evaluation: z.array(EvaluationItemSchema).nullable().optional(),
  rc_profile: RcProfileSchema.nullable().optional(),
  pipeline_status: z.enum(['success', 'partial_success', 'failed']).optional(),
  updated_at: ISODateString.optional()
});

export const SubmissionStatusUpdateSchema = z.object({
  status: z.enum(['submitted', 'reviewed', 'needs_followup', 'archived']),
  educator_notes: z.string().optional()
});

export type SubmissionCreateDTO = z.infer<typeof SubmissionCreateSchema>;
export type SubmissionV2ResponseDTO = z.infer<typeof SubmissionV2ResponseSchema>;
export type SubmissionStatusUpdateDTO = z.infer<typeof SubmissionStatusUpdateSchema>;

// Default export the primary request schema (for creating a submission)
export default SubmissionCreateSchema;
