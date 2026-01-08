import express from 'express';
import { authMiddleware } from '../../middleware/token-auth.js';
import submissionsController from '../../controllers/v1/submissions-controller.js';

const router = express.Router();

router.use(authMiddleware);

// List submissions (optionally filter by assignment)
router.get('/', submissionsController.listSubmissions);

// Create a submission
router.post('/', submissionsController.createSubmission);

// Get a single submission
router.get('/:id', submissionsController.getSubmissionById);

// Update submission fields
router.put('/:id', submissionsController.updateSubmission);

// Update submission status (and optional teacher notes)
router.patch('/:id/status', submissionsController.updateStatus);

// Update AI feedback for a submission
router.patch('/:id/ai-feedback', submissionsController.updateAIFeedback);

// Delete a submission
router.delete('/:id', submissionsController.deleteSubmission);

export default router;
