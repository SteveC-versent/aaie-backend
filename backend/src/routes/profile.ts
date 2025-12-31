import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

// Use existing model if already compiled, otherwise define (safe with HMR)
const Profile =
  mongoose.models.Profile ||
  mongoose.model(
    "Profile",
    new mongoose.Schema(
      {
        user_id: { type: String, required: true, unique: true },
        name: { type: String, required: true },
        role: { type: String, default: "educator" },
        institution: { type: String },
      },
      { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
    )
  );

/** GET /api/profile  -> create-if-missing (same as server.ts) */
router.get("/", async (req, res) => {
  const r = req as unknown as { userId?: string };
  const userId = r.userId;
  let profile = await Profile.findOne({ user_id: userId });
  if (!profile) {
    profile = await Profile.create({ user_id: userId, name: "New User", role: "educator" });
  }
  res.json(profile);
});

/** PUT /api/profile  -> update (same as server.ts) */
router.put("/", async (req, res) => {
  const r = req as unknown as { userId?: string };
  const userId = r.userId;
  const updated = await Profile.findOneAndUpdate({ user_id: userId }, req.body, {
    new: true,
    upsert: true,
  });
  res.json(updated);
});

export default router;
