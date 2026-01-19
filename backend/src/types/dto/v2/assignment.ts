import { z } from 'zod';
import mongoose from 'mongoose';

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
    poor: z.string(),
  }),
});

// Define the lean interface once for submission and evaluation controllers to use
export interface AssignmentLean {
  id?: string;
  _id?: mongoose.Types.ObjectId | string;                 // Added: Support for Mongoose raw ID
  created_at: string | Date; // Updated: Support for Date objects from DB
  description: string;
  title: string;
  unit_code: string;
  due_at: string | Date | null; // Updated: Support for Date objects from DB
  domain: string;
  rubric?: {
    rubric_id: string;
    criteria: Array<z.infer<typeof RubricCriterionSchema>>;
  };
  owner_id?: mongoose.Types.ObjectId | string; // Updated: Support for ObjectId or string from DB
}

// Create (POST /v2/assignments)
const AssignmentBaseSchema = z.object({
  title: z.string().min(1),
  unit_code: z.string().min(1),
  due_at: z.string().refine((s) => !Number.isNaN(Date.parse(s)), { message: "due_at must be ISO" }).optional(),
  due_date: z.string().optional(), // V2 compatibility
  domain: z.string().min(1),
  description: z.string().min(1).optional(),
  assignment_description: z.string().optional(), // V2 compatibility
  metadata: z.object({ stud_mode: z.boolean().optional() }).passthrough().optional(),

  rubric: z
    .object({
      rubric_id: z.string().min(1),
      criteria: z.array(RubricCriterionSchema).min(1),
    })
    .superRefine((r, ctx) => {
      // sum weights = 100
      const sum = r.criteria.reduce((acc, c) => acc + (c.weight ?? 0), 0);
      if (Math.abs(sum - 100) > 1e-6) {
        ctx.addIssue({
          code: 'custom',
          path: ['criteria'],
          message: 'Sum of rubric criteria weights must equal 100',
        });
      }

      // unique criterion_id
      const ids = r.criteria.map((c) => c.criterion_id);
      const unique = new Set(ids);
      if (unique.size !== ids.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['criteria'],
          message: 'criterion_id values must be unique',
        });
      }
    }),
});

export const AssignmentCreateSchema = AssignmentBaseSchema.superRefine((v, ctx) => {
  if (!v.description && !v.assignment_description) {
    ctx.addIssue({
      code: 'custom',
      path: ['description'],
      message: 'description is required',
    });
  }
  if (!v.due_at && !v.due_date) {
    ctx.addIssue({
      code: 'custom',
      path: ['due_at'],
      message: 'due_at is required',
    });
  }
});

export type AssignmentCreateDTO = z.infer<typeof AssignmentCreateSchema>;
export default AssignmentCreateSchema;

// Update (PUT /v2/assignments/:id)
export const AssignmentUpdateSchema = AssignmentBaseSchema.partial().strict();
export type AssignmentUpdateDTO = z.infer<typeof AssignmentUpdateSchema>;

// List (GET /v2/assignments)
const BoolQuery = z.preprocess((v) => {
  if (v === true || v === 'true' || v === '1' || v === 1) return true;
  if (v === false || v === 'false' || v === '0' || v === 0) return false;
  return v;
}, z.boolean());

export const AssignmentListQuerySchema = z
  .object({
    // Removed pagination parameters for compatible with frontend
    //limit: z.coerce.number().int().min(1).max(100).default(20),
    //page: z.coerce.number().int().min(1).default(1),
    //offset: z.coerce.number().int().min(0).optional(),

    sort_by: z.enum(['created_at', 'due_date', 'due_at', 'title']).default('created_at'),
    sort_order: z.enum(['asc', 'desc']).default('desc'),

    domain: z.string().min(1).optional(),
    active: BoolQuery.optional(),
    stud_mode: BoolQuery.optional(),
  })
  .strict();

export type AssignmentListQueryDTO = z.infer<typeof AssignmentListQuerySchema>;

// Response schema (docs/tests)
export const AssignmentResponseV2Schema = z.object({
  id: z.string(),
  title: z.string(),
  unit_code: z.string(),
  due_at: z.string(),
  description: z.string(),
  domain: z.string(),
  rubric: z
    .object({
      rubric_id: z.string(),
      criteria: z.array(RubricCriterionSchema),
    })
    .optional(),
  created_at: z.string(),
});

export type AssignmentResponseV2DTO = z.infer<typeof AssignmentResponseV2Schema>;
