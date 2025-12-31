import mongoose, { Schema, Document } from 'mongoose';

export interface SubmissionDocument extends Document {
  assignment_id: mongoose.Types.ObjectId;
  student_id: string;
  student_name?: string;
  content?: string;
  file_url?: string;
  status: 'draft' | 'submitted' | 'reviewed' | 'needs_followup' | 'archived';
  chat_log?: string;
  prompt_text?: string;
  submitted_at?: Date;
  reviewed_at?: Date;
  reviewed_by?: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}

const SubmissionSchema = new Schema({
  assignment_id: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true },
  student_id: { type: String, required: true, trim: true },
  student_name: { type: String, trim: true },
  content: { type: String },
  file_url: { type: String },
  status: { type: String, enum: ['draft', 'submitted', 'reviewed', 'needs_followup', 'archived'], default: 'draft' },
  chat_log: { type: String },
  prompt_text: { type: String },
  submitted_at: { type: Date },
  reviewed_at: { type: Date },
  reviewed_by: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

export const Submission = mongoose.model<SubmissionDocument>('Submission', SubmissionSchema);
export default Submission;
