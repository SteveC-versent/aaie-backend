import mongoose, { Schema, Document } from 'mongoose';

export interface AssignmentDocument extends Document {
  domain?: string;
  prompt?: string;
  rubric?: {
    rubric_id: string;
    criteria: Array<{
      criterion_id: string;
      name: string;
      description: string;
      performance_descriptors: {
        excellent: string;
        good: string;
        average: string;
        needs_improvement: string;
        poor: string;
      };
    }>;
  };
  submissions: Array<{
    final_submission: string;
    label_type: 'AI' | 'Human' | 'Hybrid';
  }>;
  isActive: boolean;
  createdBy?: string;
  created_at: Date;
  updated_at: Date;
  // UI / server fields (optional)
  title?: string;
  unit_code?: string;
  description?: string;
  due_at?: Date;
  owner_id?: mongoose.Types.ObjectId;
  prompt_text?: string;
  rubric_criteria?: Record<string, unknown> | undefined;
  isPublished?: boolean;
  maxSubmissions?: number;
  status?: 'active' | 'closed';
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
  performance_descriptors: { type: PerformanceDescriptorsSchema, required: true }
}, { _id: false });

const RubricSchema = new Schema({
  rubric_id: { type: String, required: true },
  criteria: [CriterionSchema]
}, { _id: false });

const SubmissionSchema = new Schema({
  final_submission: { type: String, required: true },
  label_type: { 
    type: String, 
    required: true, 
    enum: ['AI', 'Human', 'Hybrid'] 
  }
}, { _id: false });

const AssignmentSchema = new Schema({
  domain: { 
    type: String, 
    index: true
  },
  // UI / server fields (kept optional to preserve existing data)
  title: { type: String, trim: true },
  unit_code: { type: String, trim: true },
  description: { type: String, trim: true },
  due_at: { type: Date },
  owner_id: { type: Schema.Types.ObjectId, ref: 'User' },
  prompt: { 
    type: String
  },
  prompt_text: { type: String, trim: true },
  rubric: { 
    type: RubricSchema
  },
  rubric_criteria: { type: Object },
  submissions: [SubmissionSchema],
  isActive: { 
    type: Boolean, 
    default: true,
    index: true
  },
  isPublished: { type: Boolean, default: false },
  maxSubmissions: { type: Number, default: 1 },
  status: { type: String, enum: ['active', 'closed'], default: 'active' },
  createdBy: { 
    type: String
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// Indexes for better query performance
AssignmentSchema.index({ domain: 1, isActive: 1 });
AssignmentSchema.index({ 'submissions.label_type': 1 });
AssignmentSchema.index({ created_at: -1 });

// Static methods
AssignmentSchema.statics.findByDomain = function(domain: string): mongoose.Query<AssignmentDocument[], AssignmentDocument> {
  return this.find({ domain, isActive: true }) as mongoose.Query<AssignmentDocument[], AssignmentDocument>;
};

AssignmentSchema.statics.findByLabelType = function(labelType: string): mongoose.Query<AssignmentDocument[], AssignmentDocument> {
  return this.find({ 
    'submissions.label_type': labelType,
    isActive: true 
  }) as mongoose.Query<AssignmentDocument[], AssignmentDocument>;
};

AssignmentSchema.statics.searchAssignments = function(query: string): mongoose.Query<AssignmentDocument[], AssignmentDocument> {
  return this.find({
    $or: [
      { domain: { $regex: query, $options: 'i' } },
      { prompt: { $regex: query, $options: 'i' } },
      { 'rubric.criteria.name': { $regex: query, $options: 'i' } }
    ],
    isActive: true
  }) as mongoose.Query<AssignmentDocument[], AssignmentDocument>;
};

export const Assignment = mongoose.model<AssignmentDocument>('Assignment', AssignmentSchema);
export default Assignment;
