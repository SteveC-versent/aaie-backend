import express from 'express';
import { PDFProcessingService } from '../services/pdf-processing-service.js';
import { RubricEvaluationService } from '../services/rubric-evaluation-service.js';
import { AIService } from '../ai-service.js';
import { devAuth } from '../middleware/auth.js';
import mongoose from 'mongoose';
const router = express.Router();
const pdfProcessingService = new PDFProcessingService();
const rubricEvaluationService = new RubricEvaluationService();
const aiService = AIService.getInstance();
// Get models after they're defined in server.ts
let Submission;
let Evaluation;
let Assignment;
// Function to initialize models (called from server.ts)
export const initializeModels = () => {
    Submission = mongoose.model('Submission');
    Evaluation = mongoose.model('Evaluation');
    Assignment = mongoose.model('Assignment');
};
// Middleware for all routes
router.use(devAuth);
/**
 * Submit PDF for rubric evaluation
 * POST /api/pdf-submission/submit
 */
router.post('/submit', pdfProcessingService.getUploadMiddleware().single('pdf'), async (req, res) => {
    try {
        const { assignmentId, student_id, student_name } = req.body;
        const file = req.file;
        if (!file) {
            return res.status(400).json({
                success: false,
                error: 'PDF file is required'
            });
        }
        if (!assignmentId || !student_id) {
            return res.status(400).json({
                success: false,
                error: 'Assignment ID and student_id are required'
            });
        }
        // Process the PDF file
        const pdfResult = await pdfProcessingService.processPDF(file);
        if (!pdfResult.success) {
            // Clean up the uploaded file
            await pdfProcessingService.cleanupFile(file.filename);
            return res.status(400).json({
                success: false,
                error: pdfResult.error || 'Failed to process PDF file'
            });
        }
        // Get the assignment by ID
        const assignment = await Assignment.findById(assignmentId);
        if (!assignment) {
            // Clean up the uploaded file
            await pdfProcessingService.cleanupFile(file.filename);
            return res.status(404).json({
                success: false,
                error: 'Assignment not found'
            });
        }
        // For regular assignments, do simple LLM classification without rubric evaluation
        const llmClassification = await aiService.classifySubmission(pdfResult.text);
        // Create a simplified evaluation result for regular assignments
        const evaluation = {
            assignment_id: assignment._id.toString(),
            domain: assignment.unit_code || 'General',
            rubric_id: 'regular_assignment',
            criterion_scores: {},
            overall_score: 0,
            overall_level: 'average',
            rubric_feedback: 'This is a regular assignment submission. No rubric evaluation available.',
            llm_classification: llmClassification,
            combined_analysis: {
                strengths: ['Submission received and processed'],
                weaknesses: ['No rubric evaluation available for regular assignments'],
                improvement_areas: ['Consider using rubric-based assignments for detailed evaluation'],
                next_steps: ['Review submission manually']
            }
        };
        // Create a submission record in the database
        const submission = new Submission({
            assignment_id: assignment._id,
            student_id: student_id,
            student_name: student_name || 'Anonymous',
            content: pdfResult.text,
            file_url: `/uploads/submissions/${file.filename}`,
            status: 'submitted',
            prompt_text: assignment.prompt,
            submitted_at: new Date()
        });
        const savedSubmission = await submission.save();
        // Create an evaluation record
        const evaluationRecord = new Evaluation({
            submission_id: savedSubmission._id,
            classification: evaluation.llm_classification.classification,
            confidence: evaluation.llm_classification.confidence,
            rubric_scores: evaluation.criterion_scores,
            llm_feedback: evaluation.rubric_feedback,
            // evaluated_by is optional and will be set to null if userId is not a valid ObjectId
            evaluated_by: req.userId && mongoose.Types.ObjectId.isValid(req.userId)
                ? new mongoose.Types.ObjectId(req.userId)
                : null
        });
        await evaluationRecord.save();
        // Add PDF-specific information to the evaluation
        const pdfEvaluation = {
            ...evaluation,
            submission_id: savedSubmission._id,
            submission_type: 'PDF',
            pdf_info: {
                filename: file.originalname,
                processed_filename: file.filename,
                file_size: pdfResult.fileSize,
                text_length: pdfResult.text.length,
                extraction_success: pdfResult.success
            },
            student_info: {
                student_id,
                student_name: student_name || 'Anonymous'
            }
        };
        res.status(200).json({
            success: true,
            evaluation: pdfEvaluation,
            submission: {
                id: savedSubmission._id,
                student_id: savedSubmission.student_id,
                student_name: savedSubmission.student_name,
                content: savedSubmission.content,
                file_url: savedSubmission.file_url,
                status: savedSubmission.status,
                created_at: savedSubmission.created_at
            },
            message: 'PDF submission evaluated and saved successfully'
        });
    }
    catch (error) {
        console.error('PDF submission error:', error);
        // Clean up uploaded file if it exists
        if (req.file) {
            await pdfProcessingService.cleanupFile(req.file.filename);
        }
        res.status(500).json({
            success: false,
            error: 'Failed to process PDF submission'
        });
    }
});
/**
 * Submit PDF and compare with sample submissions
 * POST /api/pdf-submission/submit-and-compare
 */
router.post('/submit-and-compare', pdfProcessingService.getUploadMiddleware().single('pdf'), async (req, res) => {
    try {
        const { assignmentId, student_id, student_name } = req.body;
        const file = req.file;
        if (!file) {
            return res.status(400).json({
                success: false,
                error: 'PDF file is required'
            });
        }
        if (!assignmentId || !student_id) {
            return res.status(400).json({
                success: false,
                error: 'Assignment ID and student_id are required'
            });
        }
        // Process the PDF file
        const pdfResult = await pdfProcessingService.processPDF(file);
        if (!pdfResult.success) {
            await pdfProcessingService.cleanupFile(file.filename);
            return res.status(400).json({
                success: false,
                error: pdfResult.error || 'Failed to process PDF file'
            });
        }
        // Get the assignment with sample submissions
        const assignment = await Assignment.findById(assignmentId);
        if (!assignment) {
            await pdfProcessingService.cleanupFile(file.filename);
            return res.status(404).json({
                success: false,
                error: 'Assignment not found'
            });
        }
        // For regular assignments, do simple LLM classification without rubric evaluation
        const llmClassification = await aiService.classifySubmission(pdfResult.text);
        // Create a simplified evaluation result for regular assignments
        const evaluation = {
            assignment_id: assignment._id.toString(),
            domain: assignment.unit_code || 'General',
            rubric_id: 'regular_assignment',
            criterion_scores: {},
            overall_score: 0,
            overall_level: 'average',
            rubric_feedback: 'This is a regular assignment submission. No rubric evaluation available.',
            llm_classification: llmClassification,
            combined_analysis: {
                strengths: ['Submission received and processed'],
                weaknesses: ['No rubric evaluation available for regular assignments'],
                improvement_areas: ['Consider using rubric-based assignments for detailed evaluation'],
                next_steps: ['Review submission manually']
            }
        };
        // Create a submission record in the database
        const submission = new Submission({
            assignment_id: assignment._id,
            student_id: student_id,
            student_name: student_name || 'Anonymous',
            content: pdfResult.text,
            file_url: `/uploads/submissions/${file.filename}`,
            status: 'submitted',
            prompt_text: assignment.prompt,
            submitted_at: new Date()
        });
        const savedSubmission = await submission.save();
        // Create an evaluation record
        const evaluationRecord = new Evaluation({
            submission_id: savedSubmission._id,
            classification: evaluation.llm_classification.classification,
            confidence: evaluation.llm_classification.confidence,
            rubric_scores: evaluation.criterion_scores,
            llm_feedback: evaluation.rubric_feedback,
            // evaluated_by is optional and will be set to null if userId is not a valid ObjectId
            evaluated_by: req.userId && mongoose.Types.ObjectId.isValid(req.userId)
                ? new mongoose.Types.ObjectId(req.userId)
                : null
        });
        await evaluationRecord.save();
        // Get sample submissions for comparison
        const sampleSubmissions = assignment.submissions.map((sub) => ({
            content: sub.final_submission,
            label_type: sub.label_type
        }));
        // Add PDF-specific information
        const pdfEvaluation = {
            ...evaluation,
            submission_id: savedSubmission._id,
            submission_type: 'PDF',
            pdf_info: {
                filename: file.originalname,
                processed_filename: file.filename,
                file_size: pdfResult.fileSize,
                text_length: pdfResult.text.length,
                extraction_success: pdfResult.success
            },
            student_info: {
                student_id,
                student_name: student_name || 'Anonymous'
            }
        };
        res.status(200).json({
            success: true,
            evaluation: pdfEvaluation,
            submission: {
                id: savedSubmission._id,
                student_id: savedSubmission.student_id,
                student_name: savedSubmission.student_name,
                content: savedSubmission.content,
                file_url: savedSubmission.file_url,
                status: savedSubmission.status,
                created_at: savedSubmission.created_at
            },
            sample_submissions: sampleSubmissions,
            comparison: {
                total_samples: sampleSubmissions.length,
                ai_samples: sampleSubmissions.filter((s) => s.label_type === 'AI').length,
                human_samples: sampleSubmissions.filter((s) => s.label_type === 'Human').length,
                hybrid_samples: sampleSubmissions.filter((s) => s.label_type === 'Hybrid').length
            },
            message: 'PDF submission evaluated, compared, and saved successfully'
        });
    }
    catch (error) {
        console.error('PDF submission and comparison error:', error);
        if (req.file) {
            await pdfProcessingService.cleanupFile(req.file.filename);
        }
        res.status(500).json({
            success: false,
            error: 'Failed to process PDF submission and comparison'
        });
    }
});
/**
 * Get PDF submission statistics
 * GET /api/pdf-submission/statistics
 */
router.get('/statistics', async (req, res) => {
    try {
        const rubrics = await rubricEvaluationService.getAvailableRubrics();
        const statistics = {
            total_rubrics: rubrics.length,
            domains: [...new Set(rubrics.map(r => r.domain))],
            total_criteria: rubrics.reduce((sum, r) => sum + r.criteria_count, 0),
            pdf_processing: {
                supported_formats: ['PDF'],
                max_file_size: '10MB',
                upload_directory: 'uploads/submissions'
            }
        };
        res.status(200).json({
            success: true,
            statistics
        });
    }
    catch (error) {
        console.error('Get PDF submission statistics error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get PDF submission statistics'
        });
    }
});
/**
 * Download processed PDF (if needed)
 * GET /api/pdf-submission/download/:filename
 */
router.get('/download/:filename', async (req, res) => {
    try {
        const { filename } = req.params;
        const fileInfo = pdfProcessingService.getFileInfo(filename);
        if (!fileInfo.exists) {
            return res.status(404).json({
                success: false,
                error: 'File not found'
            });
        }
        res.download(fileInfo.path, filename, (err) => {
            if (err) {
                console.error('File download error:', err);
                res.status(500).json({
                    success: false,
                    error: 'Failed to download file'
                });
            }
        });
    }
    catch (error) {
        console.error('Download error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to download file'
        });
    }
});
export default router;
