import express from 'express';
import { authMiddleware } from '../../middleware/token-auth.js';
import { evaluationController } from '../../controllers/v1/index.js';

const router = express.Router();

// Middleware for all routes
router.use(authMiddleware);

router.post('/evaluate', evaluationController.evaluateSubmission);
router.get('/rubrics', evaluationController.getAvailableRubrics);
router.get('/rubric/:domain', evaluationController.getRubricByDomain);
router.post('/compare', evaluationController.compareSubmission);
router.get('/statistics', evaluationController.getStatistics);

export default router;
