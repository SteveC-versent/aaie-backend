import mongoose, { Schema, Document } from 'mongoose';

export interface EvaluationDocument extends Document {
  submission_id: mongoose.Types.ObjectId;
  classification: 'Human' | 'AI' | 'Hybrid';
  confidence: number;
  rubric_scores: Record<string, unknown>;
  llm_feedback?: string;
  teacher_notes?: string;
  evaluation_history: Array<{
    timestamp: Date;
    classification: string;
    confidence: number;
    rubric_scores: Record<string, unknown>;
    llm_feedback?: string;
    teacher_notes?: string;
  }>;
  published_at?: Date;
  evaluated_by?: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}

const EvaluationHistorySchema = new Schema({
  timestamp: { type: Date, default: Date.now },
  classification: String,
  confidence: Number,
  rubric_scores: Object,
  llm_feedback: String,
  teacher_notes: String
}, { _id: false });

const EvaluationSchema = new Schema({
  submission_id: { type: Schema.Types.ObjectId, ref: 'Submission', required: true, unique: true },
  classification: { type: String, enum: ['Human', 'AI', 'Hybrid'], required: true },
  confidence: { type: Number, required: true, min: 0, max: 1 },
  rubric_scores: { type: Object, default: {} },
  llm_feedback: { type: String },
  teacher_notes: { type: String },
  evaluation_history: [EvaluationHistorySchema],
  published_at: { type: Date },
  evaluated_by: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

export const Evaluation = mongoose.model<EvaluationDocument>('Evaluation', EvaluationSchema);
export default Evaluation;
