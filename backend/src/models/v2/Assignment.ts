import mongoose, { Schema, Document } from 'mongoose';

export interface AssignmentV2Document extends Document {
  title: string;
  unit_code: string;
  description: string;
  due_date?: Date;
  domain?: string;
  rubric: {
    rubric_id: string;
    criteria: Array<{
      criterion_id: string;
      name: string;
      description: string;
      weight: number;
      performance_descriptors: Record<string, string>;
    }>;
  };
  isPublished?: boolean;
  metadata?: Record<string, unknown> | null;
  created_at: Date;
  updated_at: Date;
}

const PerformanceDescriptorsSchema = new Schema({
  excellent: { type: String, required: true },
  good: { type: String, required: true },
  average: { type: String, required: true },
  needs_improvement: { type: String, required: true },
  poor: { type: String, required: true }
}, { _id: false });

const CriterionSchema = new Schema({
  criterion_id: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  weight: { type: Number, required: true },
  performance_descriptors: { type: PerformanceDescriptorsSchema, required: true }
}, { _id: false });

const RubricSchema = new Schema({
  rubric_id: { type: String, required: true },
  criteria: { type: [CriterionSchema], required: true }
}, { _id: false });

const AssignmentV2Schema = new Schema({
  title: { type: String, required: true },
  unit_code: { type: String, required: true },
  description: { type: String, required: true },
  due_date: { type: Date },
  domain: { type: String },
  owner_id: { type: Schema.Types.ObjectId, ref: 'User' },
  rubric: { type: RubricSchema, required: true },
  isPublished: { type: Boolean, default: false },
  metadata: { type: Schema.Types.Mixed }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

AssignmentV2Schema.index({ domain: 1 });

export const AssignmentV2 = mongoose.model<AssignmentV2Document>('AssignmentV2', AssignmentV2Schema);
export default AssignmentV2;
