import mongoose, { Schema, Document } from 'mongoose';

export interface IAssignment extends Document {
  domain: string;
  prompt: string;
  rubric: {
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
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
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
    required: true,
    index: true
  },
  prompt: { 
    type: String, 
    required: true 
  },
  rubric: { 
    type: RubricSchema, 
    required: true 
  },
  submissions: [SubmissionSchema],
  isActive: { 
    type: Boolean, 
    default: true,
    index: true
  },
  createdBy: { 
    type: String, 
    required: true 
  }
}, {
  timestamps: true
});

// Indexes for better query performance
AssignmentSchema.index({ domain: 1, isActive: 1 });
AssignmentSchema.index({ 'submissions.label_type': 1 });
AssignmentSchema.index({ createdAt: -1 });

// Static methods
AssignmentSchema.statics.findByDomain = function(domain: string) {
  return this.find({ domain, isActive: true });
};

AssignmentSchema.statics.findByLabelType = function(labelType: string) {
  return this.find({ 
    'submissions.label_type': labelType,
    isActive: true 
  });
};

AssignmentSchema.statics.searchAssignments = function(query: string) {
  return this.find({
    $or: [
      { domain: { $regex: query, $options: 'i' } },
      { prompt: { $regex: query, $options: 'i' } },
      { 'rubric.criteria.name': { $regex: query, $options: 'i' } }
    ],
    isActive: true
  });
};

export const JSONAssignment = mongoose.model<IAssignment>('JSONAssignment', AssignmentSchema);
