import { Request, Response } from 'express';
import mongoose from 'mongoose';

const Profile =
  mongoose.models.Profile ||
  mongoose.model(
    'Profile',
    new mongoose.Schema(
      {
        user_id: { type: String, required: true, unique: true },
        name: { type: String, required: true },
        role: { type: String, default: 'educator' },
        institution: { type: String }
      },
      { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
    )
  );

export const devLogin = async (req: Request, res: Response): Promise<void> => {
  const DEMO_USER_ID = process.env.DEMO_USER_ID || 'demo-educator';
  const { user_id, name, role, institution } = req.body || {};
  const uid = (typeof user_id === 'string' && user_id.trim()) || DEMO_USER_ID;

  let profile = await Profile.findOne({ user_id: uid });
  if (!profile) {
    profile = await Profile.create({
      user_id: uid,
      name: name || 'Demo Educator',
      role: role || 'educator',
      institution: institution || 'AAIE'
    });
  } else {
    let changed = false;
    if (name) { profile.name = name; changed = true; }
    if (role) { profile.role = role; changed = true; }
    if (institution) { profile.institution = institution; changed = true; }
    if (changed) await profile.save();
  }

  res.json({ ok: true, profile, user_id: uid });
};

export default { devLogin };
