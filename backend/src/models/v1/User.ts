import mongoose, { Schema, Document } from 'mongoose';

export interface UserDocument extends Document {
  email: string;
  password: string;
  name: string;
  role: 'educator' | 'admin';
  institution?: string;
  profile_picture?: string;
  profile_image?: string;
  isActive: boolean;
  lastLogin?: Date;
  created_at: Date;
  updated_at: Date;
}

const UserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  role: { type: String, enum: ['educator', 'admin'], default: 'educator' },
  institution: { type: String, trim: true },
  profile_picture: { type: String },
  profile_image: { type: String },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

export const User = mongoose.model<UserDocument>('User', UserSchema);
export default User;
