import express from 'express';
import { submit } from '../../controllers/v2/submissions-controller.js';
import {
  createAssignment,
  listAssignments,
  getAssignment,
  updateAssignment,
  deleteAssignment,
} from '../../controllers/v2/assignments-controller.js';

import validate, { validateQuery }  from '../../middleware/validate.js';
import { authMiddleware } from '../../middleware/token-auth.js';
import requireRole from '../../middleware/require-role.js';

import {
  AssignmentCreateSchema,
  AssignmentUpdateSchema,
  AssignmentListQuerySchema,
} from '../../types/dto/v2/assignment.js';

const router = express.Router();

// POST /v2/assignments
router.post(
  '/',
  authMiddleware,
  requireRole('educator', 'admin'),
  validate(AssignmentCreateSchema),
  createAssignment
);

// GET /v2/assignments
router.get(
  '/',
  authMiddleware,
  requireRole('educator', 'admin'),
  validateQuery(AssignmentListQuerySchema),
  listAssignments
);

// GET /v2/assignments/:id
router.get(
  '/:id',
  authMiddleware,
  requireRole('educator', 'admin'),
  getAssignment
);

// PUT /v2/assignments/:id
router.put(
  '/:id',
  authMiddleware,
  requireRole('educator', 'admin'),
  validate(AssignmentUpdateSchema),
  updateAssignment
);

// DELETE /v2/assignments/:id
router.delete(
  '/:id',
  authMiddleware,
  requireRole('educator', 'admin'),
  deleteAssignment
);

// POST /assignments/:id/submit
// Require authentication for submissions (educators/admin only in v2)
import { SubmissionCreateSchema } from '../../types/dto/v2/submission.js';
router.post('/:id/submit', authMiddleware, requireRole('educator', 'admin'), validate(SubmissionCreateSchema), submit);

export default router;