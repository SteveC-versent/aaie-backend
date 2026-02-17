import mongoose, { Schema, Document, Model } from 'mongoose';

export interface AssignmentV2Document extends Document {
  title: string;
  unit_code: string;
  description: string;
  due_at?: Date;
  domain?: string;
  owner_id: mongoose.Types.ObjectId;
  rubric: {
    rubric_id: string;
    criteria: Array<{
      criterion_id: string;
      name: string;
      description: string;
      weight: number;
      performance_descriptors: {    //performance_descriptors: Record<string, string>};
        excellent: string;
        good: string;
        average: string;
        needs_improvement: string;
        poor: string;
      };
    }>;
  };
  rubric_version?: number;
  rubric_snapshot?: Record<string, unknown>;
  isPublished?: boolean;
  metadata?: Record<string, unknown> | null;
  created_at: Date;
  updated_at: Date;
}

const PerformanceDescriptorsSchema = new Schema(
  {
    excellent: { type: String, required: true },
    good: { type: String, required: true },
    average: { type: String, required: true },
    needs_improvement: { type: String, required: true },
    poor: { type: String, required: true }
  },
  { _id: false }
);

const CriterionSchema = new Schema(
  {
    criterion_id: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    weight: { type: Number, required: true },
    performance_descriptors: { type: PerformanceDescriptorsSchema, required: true }
  },
  { _id: false }
);

const RubricSchema = new Schema(
  {
    rubric_id: { type: String, required: true },
    criteria: { type: [CriterionSchema], required: true }
  },
  { _id: false }
);

const AssignmentV2Schema = new Schema(
  {
    title: { type: String, required: true },
    unit_code: { type: String, required: true },
    description: { type: String, required: true },
    due_at: { type: Date },
    domain: { type: String },
    owner_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rubric: { type: RubricSchema, required: true },
    rubric_version: { type: Number, default: 0 },
    rubric_snapshot: { type: Schema.Types.Mixed },
    isPublished: { type: Boolean, default: false },
    metadata: { type: Schema.Types.Mixed, default: {} }
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

AssignmentV2Schema.index({ domain: 1 });
AssignmentV2Schema.index({ owner_id: 1, created_at: -1 });
AssignmentV2Schema.index({ domain: 1, isPublished: 1, created_at: -1 });
AssignmentV2Schema.index({ 'metadata.stud_mode': 1 });

export const AssignmentV2: Model<AssignmentV2Document> =
  (mongoose.models.AssignmentV2 as Model<AssignmentV2Document>) ||
  mongoose.model<AssignmentV2Document>('AssignmentV2', AssignmentV2Schema);

export default AssignmentV2;
