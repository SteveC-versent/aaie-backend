import mongoose, { Schema, Document } from 'mongoose';

export interface RcProfileDocument extends Document {
  chatlog_id?: string;
  profile_generated_at?: Date;
  scores?: Record<string, number>;
  ai_use_pattern?: string;
  process_notes?: string;
  indicator_metrics?: Record<string, unknown>;
  explainability_evidence?: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

const RcProfileSchema = new Schema({
  chatlog_id: { type: String },
  profile_generated_at: { type: Date },
  scores: { type: Schema.Types.Mixed },
  ai_use_pattern: { type: String },
  process_notes: { type: String },
  indicator_metrics: { type: Schema.Types.Mixed },
  explainability_evidence: { type: Schema.Types.Mixed }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

export const RcProfile = mongoose.model<RcProfileDocument>('RcProfile', RcProfileSchema);
export default RcProfile;
