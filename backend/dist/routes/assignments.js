import express from 'express';
import { AssignmentService } from '../services/assignment-service.js';
import { devAuth } from '../middleware/auth.js';
const router = express.Router();
const assignmentService = new AssignmentService();
// Middleware for all assignment routes
router.use(devAuth);
/**
 * Load assignments from JSON files
 * POST /api/assignments/load-from-json
 */
router.post('/load-from-json', async (req, res) => {
    try {
        const result = await assignmentService.loadAssignmentsFromJSON();
        res.json({
            success: true,
            message: `Successfully loaded ${result.loaded} assignments`,
            loaded: result.loaded,
            errors: result.errors
        });
    }
    catch (error) {
        console.error('Error loading assignments from JSON:', error);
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
        const { domain, labelType } = req.query;
        const filter = {};
        if (domain)
            filter.domain = domain;
        if (labelType)
            filter.labelType = labelType;
        const assignments = await assignmentService.getAssignments(filter);
        res.json({
            success: true,
            assignments
        });
    }
    catch (error) {
        console.error('Error getting assignments:', error);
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
        const { query, domain, page, limit } = req.query;
        const searchParams = {
            query: query,
            domain: domain,
            page: page ? parseInt(page) : 1,
            limit: limit ? parseInt(limit) : 10
        };
        const result = await assignmentService.searchAssignments(searchParams);
        res.json({
            success: true,
            ...result
        });
    }
    catch (error) {
        console.error('Error searching assignments:', error);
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
        const domains = await assignmentService.getAvailableDomains();
        res.json({
            success: true,
            domains
        });
    }
    catch (error) {
        console.error('Error getting domains:', error);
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
        const statistics = await assignmentService.getAssignmentStatistics();
        res.json({
            success: true,
            statistics
        });
    }
    catch (error) {
        console.error('Error getting assignment statistics:', error);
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
        const { domain } = req.params;
        const assignments = await assignmentService.getAssignmentsByDomain(domain);
        res.json({
            success: true,
            assignments
        });
    }
    catch (error) {
        console.error('Error getting assignments by domain:', error);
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
        const { id } = req.params;
        const assignment = await assignmentService.getAssignmentById(id);
        if (!assignment) {
            return res.status(404).json({
                success: false,
                error: 'Assignment not found'
            });
        }
        res.json({
            success: true,
            assignment
        });
    }
    catch (error) {
        console.error('Error getting assignment by ID:', error);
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
        const { labelType } = req.params;
        if (!['AI', 'Human', 'Hybrid'].includes(labelType)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid label type. Must be AI, Human, or Hybrid'
            });
        }
        const submissions = await assignmentService.getSubmissionsByLabelType(labelType);
        res.json({
            success: true,
            submissions
        });
    }
    catch (error) {
        console.error('Error getting submissions by label type:', error);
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
        const assignmentData = req.body;
        const createdBy = req.userId;
        const assignment = await assignmentService.createAssignment(assignmentData, createdBy);
        res.status(201).json({
            success: true,
            assignment
        });
    }
    catch (error) {
        console.error('Error creating assignment:', error);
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
        const { id } = req.params;
        const updateData = req.body;
        const assignment = await assignmentService.updateAssignment(id, updateData);
        if (!assignment) {
            return res.status(404).json({
                success: false,
                error: 'Assignment not found'
            });
        }
        res.json({
            success: true,
            assignment
        });
    }
    catch (error) {
        console.error('Error updating assignment:', error);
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
        const { id } = req.params;
        const deleted = await assignmentService.deleteAssignment(id);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'Assignment not found'
            });
        }
        res.json({
            success: true,
            message: 'Assignment deleted successfully'
        });
    }
    catch (error) {
        console.error('Error deleting assignment:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete assignment'
        });
    }
});
export default router;
