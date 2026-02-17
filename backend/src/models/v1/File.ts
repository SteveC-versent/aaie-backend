import mongoose, { Schema, Document } from 'mongoose';

export interface FileDocument extends Document {
  filename: string;
  original_name: string;
  mime_type: string;
  size: number;
  uploaded_by: mongoose.Types.ObjectId;
  assignment_id?: mongoose.Types.ObjectId;
  submission_id?: mongoose.Types.ObjectId;
  file_path: string;
  isPublic: boolean;
  download_count: number;
  created_at: Date;
  updated_at: Date;
}

const FileSchema = new Schema({
  filename: { type: String, required: true },
  original_name: { type: String, required: true },
  mime_type: { type: String, required: true },
  size: { type: Number, required: true },
  uploaded_by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  assignment_id: { type: Schema.Types.ObjectId, ref: 'Assignment' },
  submission_id: { type: Schema.Types.ObjectId, ref: 'Submission' },
  file_path: { type: String, required: true },
  isPublic: { type: Boolean, default: false },
  download_count: { type: Number, default: 0 }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

export const File = mongoose.model<FileDocument>('File', FileSchema);
export default File;
