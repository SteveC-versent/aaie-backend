import express from 'express';
import { reRunEvaluation } from '../../controllers/v2/evaluation-controller.js';
import { reRunRcProfile } from '../../controllers/v2/rc-profile-controller.js';
import { authMiddleware } from '../../middleware/token-auth.js';
import requireRole from '../../middleware/require-role.js';

const router = express.Router();

// Manual re-run evaluation (educator/admin only)
router.post('/:submissionId/evaluate', authMiddleware, requireRole('educator', 'admin'), reRunEvaluation);

// Manual re-run RC profile (educator/admin only)
router.post('/:submissionId/rc-profile', authMiddleware, requireRole('educator', 'admin'), reRunRcProfile);

export default router;
