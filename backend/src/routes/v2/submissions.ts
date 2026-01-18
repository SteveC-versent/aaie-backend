import express from 'express';
import { listSubmissions, getSubmission, getSubmissionStatus, updateSubmissionStatus, deleteSubmission } from '../../controllers/v2/submissions-controller.js';
import { authMiddleware } from '../../middleware/token-auth.js';
import requireRole from '../../middleware/require-role.js';
import validate from '../../middleware/validate.js';
import { SubmissionStatusUpdateSchema } from '../../types/dto/v2/submission.js';
import { reRunEvaluation, reRunRcProfile } from '../../controllers/v2/evaluation-controller.js';

const router = express.Router();

// Manual re-run evaluation (educator/admin only)
router.post('/:submissionId/evaluate', authMiddleware, requireRole('educator', 'admin'), reRunEvaluation);

// Manual re-run RC profile (educator/admin only)
router.post('/:submissionId/rc-profile', authMiddleware, requireRole('educator', 'admin'), reRunRcProfile);

// GET /submissions - list submissions (educator/admin only)
router.get('/', authMiddleware, requireRole('educator', 'admin'), listSubmissions);

// GET /submissions/:submissionId - fetch a submission (educator/admin only)
router.get('/:submissionId', authMiddleware, requireRole('educator', 'admin'), getSubmission);

// GET /submissions/:submissionId/status - read pipeline execution status
router.get('/:submissionId/status', authMiddleware, requireRole('educator', 'admin'), getSubmissionStatus);

// PATCH /submissions/:submissionId/status - update status (educator/admin only)
router.patch('/:submissionId/status', authMiddleware, requireRole('educator', 'admin'), validate(SubmissionStatusUpdateSchema), updateSubmissionStatus);

// DELETE /submissions/:submissionId - hard delete a submission (educator/admin only)
router.delete('/:submissionId', authMiddleware, requireRole('educator', 'admin'), deleteSubmission);

export default router;
