import { Router } from "express";
import mongoose from "mongoose";
const router = Router();
const Profile = mongoose.models.Profile ||
    mongoose.model("Profile", new mongoose.Schema({
        user_id: { type: String, required: true, unique: true },
        name: { type: String, required: true },
        role: { type: String, default: "educator" },
        institution: { type: String },
    }, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }));
/**
 * POST /api/auth/dev-login
 * body: { user_id?: string, name?: string, role?: string, institution?: string }
 * Creates/ensures a profile for that user_id (or DEMO_USER_ID) and returns it.
 * No JWT — matches your dev-auth approach.
 */
router.post("/dev-login", async (req, res) => {
    const DEMO_USER_ID = process.env.DEMO_USER_ID || "demo-educator";
    const { user_id, name, role, institution } = req.body || {};
    const uid = (typeof user_id === "string" && user_id.trim()) || DEMO_USER_ID;
    let profile = await Profile.findOne({ user_id: uid });
    if (!profile) {
        profile = await Profile.create({
            user_id: uid,
            name: name || "Demo Educator",
            role: role || "educator",
            institution: institution || "AAIE",
        });
    }
    else {
        if (name)
            profile.name = name;
        if (role)
            profile.role = role;
        if (institution)
            profile.institution = institution;
        await profile.save();
    }
    res.json({ ok: true, profile, user_id: uid });
});
export default router;
