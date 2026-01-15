import express from 'express';
import { submit } from '../../controllers/v2/submissions-controller.js';
import {
  createAssignment,
  listAssignments,
  getAssignment,
} from '../../controllers/v2/assignments-controller.js';

import validate from '../../middleware/validate.js';
import * as tokenAuth from '../../middleware/token-auth.js';
import requireRole from '../../middleware/require-role.js';

import type { Request, Response, NextFunction } from 'express';
import { ZodError, type ZodSchema } from 'zod';

import {
  AssignmentCreateSchema,
  AssignmentListQuerySchema,
} from '../../types/dto/v2/assignment.js';

// validates req.query, attaches validatedQuery, returns 422 on zod error
const validateQuery =
  (schema: ZodSchema<unknown>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req.query);
      (req as Request & { validatedQuery?: unknown }).validatedQuery = parsed;
      next();
    } catch (err: unknown) {
      if (err instanceof ZodError) {
        res.status(422).json({ error: 'Validation failed', details: err.errors });
        return;
      }
      res.status(422).json({ error: 'Validation failed', details: String(err) });
    }
  };

const router = express.Router();

const authMw =
  (tokenAuth as unknown as { authMiddleware?: express.RequestHandler }).authMiddleware ??
  (tokenAuth as unknown as { default?: express.RequestHandler }).default;

if (!authMw) {
  throw new Error('token-auth middleware not found. Expected authMiddleware or default export.');
}

// POST /v2/assignments
router.post(
  '/',
  authMw,
  requireRole('educator', 'admin'),
  validate(AssignmentCreateSchema),
  createAssignment
);

// GET /v2/assignments
router.get(
  '/',
  authMw,
  requireRole('educator', 'admin'),
  validateQuery(AssignmentListQuerySchema),
  listAssignments
);

// GET /v2/assignments/:id
router.get(
  '/:id',
  authMw,
  requireRole('educator', 'admin'),
  getAssignment
);

// POST /assignments/:id/submit
// Require authentication for submissions (educators/admin only in v2)
import { SubmissionCreateSchema } from '../../types/dto/v2/submission.js';
router.post('/:id/submit', authMw, requireRole('educator', 'admin'), validate(SubmissionCreateSchema), submit);

export default router;