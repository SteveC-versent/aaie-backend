import express from 'express';
import { devAuth } from '../middleware/auth.js';
import logger from '../utils/logger.js';
import * as assignmentsController from '../controllers/assignments-controller.js';

const router = express.Router();

// Middleware for all assignment routes
router.use(devAuth);

/**
 * Load assignments from JSON files
 * POST /api/assignments/load-from-json
 */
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

/**
 * Get all assignments with optional filtering
 * GET /api/assignments
 */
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

/**
 * Search assignments
 * GET /api/assignments/search
 */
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

/**
 * Get available domains
 * GET /api/assignments/domains
 */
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

/**
 * Get assignment statistics
 * GET /api/assignments/statistics
 */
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

/**
 * Get assignments by domain
 * GET /api/assignments/domain/:domain
 */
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

/**
 * Get assignment by ID
 * GET /api/assignments/:id
 */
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

/**
 * Get submissions by label type
 * GET /api/assignments/submissions/:labelType
 */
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

/**
 * Create a new assignment
 * POST /api/assignments
 */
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

/**
 * Update an assignment
 * PUT /api/assignments/:id
 */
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

/**
 * Delete an assignment
 * DELETE /api/assignments/:id
 */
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
