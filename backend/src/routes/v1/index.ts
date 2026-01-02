import express from 'express';
import assignments from './assignments.js';
import rubricEvaluation from './rubric-evaluation.js';
import pdfSubmission, { initializeModels as initializePdfModels } from './pdf-submission.js';

const router = express.Router();

// Mount subroutes under their respective paths
// Keep existing `/json-assignments` for compatibility but also expose
// `/assignments` so callers using the original paths continue to work.
router.use('/json-assignments', assignments);
router.use('/assignments', assignments);
router.use('/rubric-evaluation', rubricEvaluation);
router.use('/pdf-submission', pdfSubmission);

export { initializePdfModels };
export default router;
