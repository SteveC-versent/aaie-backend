import express from 'express';
import { reRunEvaluation } from '../../controllers/v2/evaluation-controller.js';
import { reRunRcProfile } from '../../controllers/v2/rc-profile-controller.js';
import { getSubmission, updateSubmissionStatus } from '../../controllers/v2/submissions-controller.js';
import { authMiddleware } from '../../middleware/token-auth.js';
import requireRole from '../../middleware/require-role.js';
import validate from '../../middleware/validate.js';
import { SubmissionStatusUpdateSchema } from '../../types/dto/v2/submission.js';

const router = express.Router();

// Manual re-run evaluation (educator/admin only)
router.post('/:submissionId/evaluate', authMiddleware, requireRole('educator', 'admin'), reRunEvaluation);

// Manual re-run RC profile (educator/admin only)
router.post('/:submissionId/rc-profile', authMiddleware, requireRole('educator', 'admin'), reRunRcProfile);

// GET /submissions/:submissionId - fetch a submission (educator/admin only)
router.get('/:submissionId', authMiddleware, requireRole('educator', 'admin'), getSubmission);

// PATCH /submissions/:submissionId/status - update status (educator/admin only)
router.patch('/:submissionId/status', authMiddleware, requireRole('educator', 'admin'), validate(SubmissionStatusUpdateSchema), updateSubmissionStatus);

export default router;
