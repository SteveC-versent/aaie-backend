import { z } from 'zod';

export const RubricCriterionSchema = z.object({
  criterion_id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  weight: z.number().min(0).max(100),
  performance_descriptors: z.object({
    excellent: z.string(),
    good: z.string(),
    average: z.string(),
    needs_improvement: z.string(),
    poor: z.string()
  })
});

export const AssignmentCreateSchema = z.object({
  title: z.string().min(1),
  unit_code: z.string().min(1),
  due_date: z.string().refine((s) => !Number.isNaN(Date.parse(s)), { message: 'due_date must be an ISO date string' }),
  description: z.string().min(1),
  domain: z.string().min(1),
  rubric: z.object({
    rubric_id: z.string().min(1),
    criteria: z.array(RubricCriterionSchema).min(1)
  }).refine((r) => {
    const sum = r.criteria.reduce((acc, c) => acc + (c.weight ?? 0), 0);
    return Math.abs(sum - 100) < 1e-6;
  }, { message: 'Sum of rubric criteria weights must equal 100' })
});

export type AssignmentCreateDTO = z.infer<typeof AssignmentCreateSchema>;

// Default export the schema (types are TS-only and cannot be values)
export default AssignmentCreateSchema;

// Assignment response schema (V2) — kept with assignment DTOs for cohesion
export const AssignmentResponseV2Schema = z.object({
  id: z.string(),
  title: z.string(),
  unit_code: z.string(),
  due_date: z.string(),
  description: z.string(),
  domain: z.string(),
  rubric: z.object({
    rubric_id: z.string(),
    criteria: z.array(RubricCriterionSchema)
  }).optional(),
  created_at: z.string()
});

export type AssignmentResponseV2DTO = z.infer<typeof AssignmentResponseV2Schema>;
