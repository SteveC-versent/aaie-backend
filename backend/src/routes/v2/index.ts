import express from 'express';
import placeholder from './placeholder.js';
import assignmentsV2 from './assignments.js';
import submissionsV2 from './submissions.js';
import utilsV2 from './utils.js';
import studMode from '../../middleware/stud-mode.js';

// v2 router scaffold. Add v2 route modules here as they are implemented.
const router = express.Router();

// Apply STUD_MODE middleware (attaches stubs when enabled)
router.use(studMode);

// Mount implemented v2 modules
router.use('/assignments', assignmentsV2);
router.use('/submissions', submissionsV2);
router.use('/utils', utilsV2);
router.use('/placeholder', placeholder);

export default router;
