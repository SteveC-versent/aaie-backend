import mongoose, { Schema, Document } from 'mongoose';

export interface SubmissionV2Document extends Document {
  assignment_id: mongoose.Types.ObjectId;
  student_id: string;
  student_name?: string;
  final_submission: string;
  chat_log?: Array<{ role: string; message: string }>;
  evaluation?: unknown[] | null;
  rc_profile?: Record<string, unknown> | null;
  pipeline_status?: 'success' | 'partial_success' | 'failed';
  status: 'submitted' | 'reviewed' | 'needs_followup' | 'archived';
  educator_notes?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: Date;
  updated_at: Date;
  // Virtual properties for the aggregate response
  submitted_at: Date;
  assignment_title?: string;
  assignment_unit?: string;
}

const ChatLogEntry = new Schema({ 
  role: { type: String, enum: ['user', 'assistant', 'system'] }, 
  message: { type: String, required: true } 
}, { _id: false });

const SubmissionV2Schema = new Schema({
  assignment_id: { type: Schema.Types.ObjectId, ref: 'AssignmentV2', required: true },
  student_id: { type: String, required: true },
  student_name: { type: String },
  final_submission: { type: String, required: true },
  chat_log: { type: [ChatLogEntry], default: [] },
  
  // LLM Evaluation results
  evaluation: { type: Schema.Types.Mixed, default: null },
  
  // LLM RC Profile results
  rc_profile: { type: Schema.Types.Mixed, default: null },
  
  metadata: { type: Schema.Types.Mixed },
  
  // Pipeline status for "Best Effort" orchestration
  pipeline_status: { 
    type: String, 
    enum: ['success', 'partial_success', 'failed'],
    default: null 
  },
  
  // Review workflow status
  status: { 
    type: String, 
    enum: ['submitted', 'reviewed', 'needs_followup', 'archived'], 
    default: 'submitted' 
  },
  
  educator_notes: { type: String, default: null }
}, { 
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  // Ensure virtuals are included when converting to JSON for the frontend
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

/* assignment_title and assignment_unit are populated from the referenced AssignmentV2.
 * Note: These require .populate('assignment_id') in the controller to function.*/
interface AssignmentV2Populated {
  title?: string;
  unit_code?: string;
}

SubmissionV2Schema.virtual('assignment_title').get(function() {
  return (this.assignment_id as AssignmentV2Populated)?.title;
});

SubmissionV2Schema.virtual('assignment_unit').get(function() {
  return (this.assignment_id as AssignmentV2Populated)?.unit_code;
});

SubmissionV2Schema.index({ assignment_id: 1, student_id: 1 });

export const SubmissionV2 = mongoose.model<SubmissionV2Document>('SubmissionV2', SubmissionV2Schema);
export default SubmissionV2;
