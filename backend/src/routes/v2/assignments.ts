import express from 'express';

import {
  createAssignment,
  listAssignments,
  getAssignment,
  updateAssignment,
  deleteAssignment,
} from '../../controllers/v2/assignments-controller.js';

import validate from '../../middleware/validate.js';
import { authMiddleware } from '../../middleware/token-auth.js';
import requireRole from '../../middleware/require-role.js';

import {
  AssignmentCreateSchema,
  AssignmentUpdateSchema,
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

export default router;
