import express from 'express';
import { authMiddleware } from '../../middleware/token-auth.js';
import logger from '../../utils/logger.js';
import { assignmentsController } from '../../controllers/v1/index.js';

const router = express.Router();

// Middleware for all assignment routes
router.use(authMiddleware);

router.post('/load-from-json', async (req, res) => {
  try {
    return await assignmentsController.loadFromJson(req, res);
  } catch (error) {
    logger.error('Error loading assignments from JSON:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load assignments from JSON files'
    });
  }
});

router.get('/', async (req, res) => {
  try {
    return await assignmentsController.getAssignments(req, res);
  } catch (error) {
    logger.error('Error getting assignments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get assignments'
    });
  }
});

router.get('/search', async (req, res) => {
  try {
    return await assignmentsController.searchAssignments(req, res);
  } catch (error) {
    logger.error('Error searching assignments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search assignments'
    });
  }
});

router.get('/domains', async (req, res) => {
  try {
    return await assignmentsController.getDomains(req, res);
  } catch (error) {
    logger.error('Error getting domains:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get domains'
    });
  }
});

router.get('/statistics', async (req, res) => {
  try {
    return await assignmentsController.getStatistics(req, res);
  } catch (error) {
    logger.error('Error getting assignment statistics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get assignment statistics'
    });
  }
});

router.get('/domain/:domain', async (req, res) => {
  try {
    return await assignmentsController.getAssignmentsByDomain(req, res);
  } catch (error) {
    logger.error('Error getting assignments by domain:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get assignments by domain'
    });
  }
});

router.get('/:id', async (req, res) => {
  try {
    return await assignmentsController.getAssignmentById(req, res);
  } catch (error) {
    logger.error('Error getting assignment by ID:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get assignment'
    });
  }
});

router.get('/submissions/:labelType', async (req, res) => {
  try {
    return await assignmentsController.getSubmissionsByLabelType(req, res);
  } catch (error) {
    logger.error('Error getting submissions by label type:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get submissions by label type'
    });
  }
});

router.post('/', async (req, res) => {
  try {
    return await assignmentsController.createAssignment(req, res);
  } catch (error) {
    logger.error('Error creating assignment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create assignment'
    });
  }
});

router.post('/:id/submit', async (req, res) => {
  try {
    return await assignmentsController.submitAssignment(req, res);
  } catch (error) {
    logger.error('Error submitting assignment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit assignment'
    });
  }
});

router.put('/:id', async (req, res) => {
  try {
    return await assignmentsController.updateAssignment(req, res);
  } catch (error) {
    logger.error('Error updating assignment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update assignment'
    });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    return await assignmentsController.deleteAssignment(req, res);
  } catch (error) {
    logger.error('Error deleting assignment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete assignment'
    });
  }
});

export default router;
