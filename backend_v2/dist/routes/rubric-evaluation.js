import express from 'express';
import { RubricEvaluationService } from '../services/rubric-evaluation-service.js';
import { devAuth } from '../middleware/auth.js';
const router = express.Router();
const rubricEvaluationService = new RubricEvaluationService();
// Middleware for all routes
router.use(devAuth);
/**
 * Evaluate a submission against a rubric
 * POST /api/rubric-evaluation/evaluate
 */
router.post('/evaluate', async (req, res) => {
    try {
        const { submission, assignment_id, domain, student_id } = req.body;
        if (!submission || !student_id) {
            return res.status(400).json({
                success: false,
                error: 'Submission content and student_id are required'
            });
        }
        // Get the assignment/rubric
        let assignment;
        if (assignment_id) {
            // Get specific assignment
            const { JSONAssignment } = await import('../models/Assignment.js');
            assignment = await JSONAssignment.findById(assignment_id);
        }
        else if (domain) {
            // Get assignment by domain
            assignment = await rubricEvaluationService.getRubricByDomain(domain);
        }
        else {
            return res.status(400).json({
                success: false,
                error: 'Either assignment_id or domain must be provided'
            });
        }
        if (!assignment) {
            return res.status(404).json({
                success: false,
                error: 'Assignment/rubric not found'
            });
        }
        // Evaluate the submission
        const evaluation = await rubricEvaluationService.evaluateSubmission(submission, assignment, student_id);
        res.status(200).json({
            success: true,
            evaluation
        });
    }
    catch (error) {
        console.error('Rubric evaluation error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to evaluate submission'
        });
    }
});
/**
 * Get available rubrics
 * GET /api/rubric-evaluation/rubrics
 */
router.get('/rubrics', async (req, res) => {
    try {
        const rubrics = await rubricEvaluationService.getAvailableRubrics();
        res.status(200).json({
            success: true,
            rubrics
        });
    }
    catch (error) {
        console.error('Get rubrics error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get available rubrics'
        });
    }
});
/**
 * Get rubric by domain
 * GET /api/rubric-evaluation/rubric/:domain
 */
router.get('/rubric/:domain', async (req, res) => {
    try {
        const { domain } = req.params;
        const rubric = await rubricEvaluationService.getRubricByDomain(domain);
        if (!rubric) {
            return res.status(404).json({
                success: false,
                error: 'Rubric not found for this domain'
            });
        }
        res.status(200).json({
            success: true,
            rubric: {
                domain: rubric.domain,
                rubric_id: rubric.rubric.rubric_id,
                criteria: rubric.rubric.criteria.map((criterion) => ({
                    criterion_id: criterion.criterion_id,
                    name: criterion.name,
                    description: criterion.description,
                    performance_descriptors: criterion.performance_descriptors
                }))
            }
        });
    }
    catch (error) {
        console.error('Get rubric error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get rubric'
        });
    }
});
/**
 * Compare submission against sample submissions
 * POST /api/rubric-evaluation/compare
 */
router.post('/compare', async (req, res) => {
    try {
        const { submission, domain, student_id } = req.body;
        if (!submission || !domain || !student_id) {
            return res.status(400).json({
                success: false,
                error: 'Submission, domain, and student_id are required'
            });
        }
        // Get the assignment with sample submissions
        const assignment = await rubricEvaluationService.getRubricByDomain(domain);
        if (!assignment) {
            return res.status(404).json({
                success: false,
                error: 'Assignment not found for this domain'
            });
        }
        // Evaluate the submission
        const evaluation = await rubricEvaluationService.evaluateSubmission(submission, assignment, student_id);
        // Get sample submissions for comparison
        const sampleSubmissions = assignment.submissions.map((sub) => ({
            content: sub.final_submission,
            label_type: sub.label_type
        }));
        res.status(200).json({
            success: true,
            evaluation,
            sample_submissions: sampleSubmissions,
            comparison: {
                total_samples: sampleSubmissions.length,
                ai_samples: sampleSubmissions.filter((s) => s.label_type === 'AI').length,
                human_samples: sampleSubmissions.filter((s) => s.label_type === 'Human').length,
                hybrid_samples: sampleSubmissions.filter((s) => s.label_type === 'Hybrid').length
            }
        });
    }
    catch (error) {
        console.error('Compare submission error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to compare submission'
        });
    }
});
/**
 * Get evaluation statistics
 * GET /api/rubric-evaluation/statistics
 */
router.get('/statistics', async (req, res) => {
    try {
        const rubrics = await rubricEvaluationService.getAvailableRubrics();
        const statistics = {
            total_rubrics: rubrics.length,
            domains: [...new Set(rubrics.map(r => r.domain))],
            total_criteria: rubrics.reduce((sum, r) => sum + r.criteria_count, 0),
            average_criteria_per_rubric: rubrics.length > 0 ?
                rubrics.reduce((sum, r) => sum + r.criteria_count, 0) / rubrics.length : 0
        };
        res.status(200).json({
            success: true,
            statistics
        });
    }
    catch (error) {
        console.error('Get statistics error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get evaluation statistics'
        });
    }
});
export default router;
