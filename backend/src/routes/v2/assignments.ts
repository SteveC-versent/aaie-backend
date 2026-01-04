import express from 'express';
import { submit, createAssignment, listAssignments, getAssignment } from '../../controllers/v2/assignments-controller.js';
import validate from '../../middleware/validate.js';
import { AssignmentCreateSchema } from '../../types/dto/v2/assignment.js';
import { authMiddleware } from '../../middleware/token-auth.js';
import requireRole from '../../middleware/require-role.js';

const router = express.Router();

// POST /assignments (create) - v2 strict validation
// Require authentication and educator/admin role to create assignments
router.post('/', authMiddleware, requireRole('educator', 'admin'), validate(AssignmentCreateSchema), createAssignment);

// POST /assignments/:id/submit
// Require authentication for submissions (educators/admin only in v2)
import { SubmissionCreateSchema } from '../../types/dto/v2/submission.js';
router.post('/:id/submit', authMiddleware, validate(SubmissionCreateSchema), submit);

// GET /assignments - list assignments (educator sees own assignments; admin sees all)
router.get('/', authMiddleware, requireRole('educator', 'admin'), listAssignments);

// GET /assignments/:id - read assignment (educator only for their own assignments)
router.get('/:id', authMiddleware, requireRole('educator', 'admin'), getAssignment);

export default router;
