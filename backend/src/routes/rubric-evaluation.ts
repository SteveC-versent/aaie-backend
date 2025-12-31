import express from 'express';
import { devAuth } from '../middleware/auth.js';
import * as evaluationController from '../controllers/evaluation-controller.js';

const router = express.Router();

// Middleware for all routes
router.use(devAuth);

/**
 * Evaluate a submission against a rubric
 * POST /api/rubric-evaluation/evaluate
 */
router.post('/evaluate', evaluationController.evaluateSubmission);

/**
 * Get available rubrics
 * GET /api/rubric-evaluation/rubrics
 */
router.get('/rubrics', evaluationController.getAvailableRubrics);

/**
 * Get rubric by domain
 * GET /api/rubric-evaluation/rubric/:domain
 */
router.get('/rubric/:domain', evaluationController.getRubricByDomain);

/**
 * Compare submission against sample submissions
 * POST /api/rubric-evaluation/compare
 */
router.post('/compare', evaluationController.compareSubmission);

/**
 * Get evaluation statistics
 * GET /api/rubric-evaluation/statistics
 */
router.get('/statistics', evaluationController.getStatistics);

export default router;
