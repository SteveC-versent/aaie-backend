import mongoose, { Schema, Document } from 'mongoose';

export interface SubmissionV2Document extends Document {
  assignment_id: mongoose.Types.ObjectId;
  student_id: string;
  student_name?: string;
  final_submission: string;
  chat_log?: Array<{ role: string; message: string }>;
  evaluation?: Record<string, unknown> | null;
  rc_profile?: Record<string, unknown> | null;
  pipeline_status?: 'success' | 'partial_success' | 'failed';
  status?: string;
  educator_notes?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: Date;
  updated_at: Date;
}

const ChatLogEntry = new Schema({ role: String, message: String }, { _id: false });

const SubmissionV2Schema = new Schema({
  assignment_id: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true },
  student_id: { type: String, required: true },
  student_name: { type: String },
  final_submission: { type: String, required: true },
  chat_log: { type: [ChatLogEntry], default: undefined },
  evaluation: { type: Schema.Types.Mixed },
  rc_profile: { type: Schema.Types.Mixed },
  metadata: { type: Schema.Types.Mixed },
  pipeline_status: { type: String, enum: ['success', 'partial_success', 'failed'] },
  status: { type: String, default: 'submitted' },
  educator_notes: { type: String }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

SubmissionV2Schema.index({ assignment_id: 1, student_id: 1 });

export const SubmissionV2 = mongoose.model<SubmissionV2Document>('SubmissionV2', SubmissionV2Schema);
export default SubmissionV2;
