import express from 'express';
import { PDFProcessingService } from '../services/pdf-processing-service.js';
import { RubricEvaluationService } from '../services/rubric-evaluation-service.js';
import { AIService } from '../ai-service.js';
import { devAuth } from '../middleware/auth.js';
import logger from '../utils/logger.js';
import mongoose from 'mongoose';

const router = express.Router();
const pdfProcessingService = new PDFProcessingService();
const rubricEvaluationService = new RubricEvaluationService();
const aiService = AIService.getInstance();

// Types for feedback analysis
type Analysis = {
  strengths: string[];
  weaknesses: string[];
  improvement_areas: string[];
  next_steps: string[];
};

// Minimal assignment document shape used in this route
type AssignmentDoc = Record<string, unknown> & {
  _id?: unknown;
  unit_code?: string;
  prompt?: string;
  submissions?: unknown[];
};

// Helper function to format AI feedback
function formatAIFeedback(feedback: unknown): string {
  if (!feedback) return 'No feedback available.';

  // If it's already a string, return it (or try to parse JSON)
  if (typeof feedback === 'string') {
    try {
      const parsed = JSON.parse(feedback);
      return formatFeedbackObject(parsed);
    } catch {
      return feedback;
    }
  }

  if (typeof feedback === 'object') {
    return formatFeedbackObject(feedback);
  }

  return 'Feedback format not recognized.';
}

function formatFeedbackObject(feedback: unknown): string {
  const parts: string[] = [];

  if (feedback && typeof feedback === 'object') {
    const fb = feedback as Record<string, unknown>;

    if (Array.isArray(fb.strengths) && fb.strengths.length > 0) {
      parts.push(`**Strengths:**\n${(fb.strengths as unknown[]).map(s => `• ${String(s)}`).join('\n')}`);
    }

    if (Array.isArray(fb.weaknesses) && fb.weaknesses.length > 0) {
      parts.push(`**Areas for Improvement:**\n${(fb.weaknesses as unknown[]).map(w => `• ${String(w)}`).join('\n')}`);
    }

    if (Array.isArray(fb.next_steps) && fb.next_steps.length > 0) {
      parts.push(`**Recommendations:**\n${(fb.next_steps as unknown[]).map(n => `• ${String(n)}`).join('\n')}`);
    }

    if (Array.isArray(fb.improvement_areas) && fb.improvement_areas.length > 0) {
      parts.push(`**Focus Areas:**\n${(fb.improvement_areas as unknown[]).map(i => `• ${String(i)}`).join('\n')}`);
    }
  }

  return parts.length > 0 ? parts.join('\n\n') : 'No specific feedback available.';
}

function extractAnalysisFromFeedback(feedback: unknown): Analysis {
  const defaultAnalysis: Analysis = {
    strengths: ['Submission analyzed with AI-powered evaluation'],
    weaknesses: [],
    improvement_areas: ['Review AI feedback for specific recommendations'],
    next_steps: ['Consider the AI classification and feedback for assessment']
  };

  if (!feedback) return defaultAnalysis;

  let feedbackObj: unknown = feedback;
  if (typeof feedback === 'string') {
    try {
      feedbackObj = JSON.parse(feedback);
    } catch {
      return defaultAnalysis;
    }
  }

  if (feedbackObj && typeof feedbackObj === 'object') {
    const fb = feedbackObj as Record<string, unknown>;
    return {
      strengths: Array.isArray(fb.strengths) ? (fb.strengths as unknown[]).map(s => String(s)) : defaultAnalysis.strengths,
      weaknesses: Array.isArray(fb.weaknesses) ? (fb.weaknesses as unknown[]).map(w => String(w)) : defaultAnalysis.weaknesses,
      improvement_areas: Array.isArray(fb.improvement_areas)
        ? (fb.improvement_areas as unknown[]).map(i => String(i))
        : (Array.isArray(fb.weaknesses) ? (fb.weaknesses as unknown[]).map(w => String(w)) : defaultAnalysis.improvement_areas),
      next_steps: Array.isArray(fb.next_steps) ? (fb.next_steps as unknown[]).map(n => String(n)) : defaultAnalysis.next_steps
    };
  }

  return defaultAnalysis;
}

// Get models after they're defined in server.ts
// Use safer indexable types instead of `any` to satisfy linting
let Submission: mongoose.Model<Record<string, unknown>>;
let Evaluation: mongoose.Model<Record<string, unknown>>;
let Assignment: mongoose.Model<Record<string, unknown>>;

// Function to initialize models (called from server.ts)
export const initializeModels = (): void => {
  Submission = mongoose.model('Submission') as mongoose.Model<Record<string, unknown>>;
  Evaluation = mongoose.model('Evaluation') as mongoose.Model<Record<string, unknown>>;
  Assignment = mongoose.model('Assignment') as mongoose.Model<Record<string, unknown>>;
};

// Middleware for all routes
router.use(devAuth);

/**
 * Submit PDF for rubric evaluation
 * POST /api/pdf-submission/submit
 */
router.post('/submit', pdfProcessingService.getUploadMiddleware().single('pdf'), async (req, res): Promise<express.Response> => {
  try {
    const { assignmentId, student_id, student_name, domain } = req.body;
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
    const assignment = await Assignment.findById(assignmentId) as unknown as AssignmentDoc;
    if (!assignment) {
      // Clean up the uploaded file
      await pdfProcessingService.cleanupFile(file.filename);
      return res.status(404).json({
        success: false,
        error: 'Assignment not found'
      });
    }

    // For regular assignments, do LLM classification using real LLM pipeline
    // Ensure the domain is valid for the LLM pipeline
    const validDomains = ['accounting', 'engineering', 'it', 'psychology', 'teaching'];
    const unitCode = typeof (assignment?.unit_code) === 'string' ? (assignment.unit_code as string) : '';
    const selectedDomain = domain && validDomains.includes(String(domain).toLowerCase())
      ? String(domain).toLowerCase()
      : (unitCode && validDomains.includes(unitCode.toLowerCase())
        ? unitCode.toLowerCase()
        : 'accounting'); // Default to accounting if invalid domain
    
    // Use full LLM evaluation pipeline for comprehensive analysis
    const llmEvaluation = await aiService.evaluateSubmission(pdfResult.text, selectedDomain, 'Evaluate this submission for quality and authenticity', {
      rubric_id: 'comprehensive_evaluation',
      criteria: [
        { criterion_id: 'content_quality', name: 'Content Quality', description: 'Overall quality of content' },
        { criterion_id: 'authenticity', name: 'Authenticity', description: 'Likelihood of human authorship' },
        { criterion_id: 'writing_style', name: 'Writing Style', description: 'Consistency and naturalness of writing' }
      ]
    });
    
    // Create comprehensive evaluation result
    const evaluation = {
      assignment_id: String(assignment._id),
      domain: selectedDomain,
      rubric_id: 'comprehensive_evaluation',
      criterion_scores: llmEvaluation.rubric_scores || {},
      overall_score: Object.values(llmEvaluation.rubric_scores || {}).length > 0 ?
        Object.values(llmEvaluation.rubric_scores).reduce((sum: number, score: unknown) => sum + (typeof score === 'number' ? score : 3), 0) / Object.values(llmEvaluation.rubric_scores).length : 3,
      overall_level: 'good' as const,
      rubric_feedback: formatAIFeedback(llmEvaluation.ai_feedback) || 'Comprehensive evaluation completed using LLM analysis.',
      llm_classification: llmEvaluation.classification,
      combined_analysis: extractAnalysisFromFeedback(llmEvaluation.ai_feedback)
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
    const rwu = req as unknown as { userId?: string };
    const evaluationRecord = new Evaluation({
      submission_id: savedSubmission._id,
      classification: evaluation.llm_classification.classification,
      confidence: evaluation.llm_classification.confidence,
      rubric_scores: evaluation.criterion_scores,
      llm_feedback: evaluation.rubric_feedback,
      // evaluated_by is optional and will be set to null if userId is not a valid ObjectId
      evaluated_by: (rwu.userId && mongoose.Types.ObjectId.isValid(rwu.userId)) ? new mongoose.Types.ObjectId(rwu.userId) : null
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

    return res.status(200).json({
      success: true,
      evaluation: pdfEvaluation,
      submission: {
        id: savedSubmission._id,
        student_id: savedSubmission.student_id,
        student_name: savedSubmission.student_name,
        content: savedSubmission.content,
        file_url: savedSubmission.file_url,
        status: savedSubmission.status,
        created_at: (savedSubmission as unknown as { created_at?: Date }).created_at
      },
      message: 'PDF submission evaluated and saved successfully'
    }) as express.Response;

  } catch (error) {
    logger.error('PDF submission error:', error);

    // Clean up uploaded file if it exists
    if (req.file) {
      await pdfProcessingService.cleanupFile(req.file.filename);
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to process PDF submission'
    }) as express.Response;
  }
});

/**
 * Submit PDF and compare with sample submissions
 * POST /api/pdf-submission/submit-and-compare
 */
router.post('/submit-and-compare', pdfProcessingService.getUploadMiddleware().single('pdf'), async (req, res): Promise<express.Response> => {
  try {
    const { assignmentId, student_id, student_name, domain } = req.body;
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
    const assignment = await Assignment.findById(assignmentId) as unknown as AssignmentDoc;
    if (!assignment) {
      await pdfProcessingService.cleanupFile(file.filename);
      return res.status(404).json({
        success: false,
        error: 'Assignment not found'
      });
    }

    // For regular assignments, do LLM classification using real LLM pipeline
    // Ensure the domain is valid for the LLM pipeline
    const validDomains = ['accounting', 'engineering', 'it', 'psychology', 'teaching'];
    const unitCode2 = typeof (assignment?.unit_code) === 'string' ? (assignment.unit_code as string) : '';
    const selectedDomain = domain && validDomains.includes(String(domain).toLowerCase())
      ? String(domain).toLowerCase()
      : (unitCode2 && validDomains.includes(unitCode2.toLowerCase())
        ? unitCode2.toLowerCase()
        : 'accounting'); // Default to accounting if invalid domain
    
    // Use full LLM evaluation pipeline for comprehensive analysis
    const llmEvaluation = await aiService.evaluateSubmission(pdfResult.text, selectedDomain, 'Evaluate this submission for quality and authenticity', {
      rubric_id: 'comprehensive_evaluation',
      criteria: [
        { criterion_id: 'content_quality', name: 'Content Quality', description: 'Overall quality of content' },
        { criterion_id: 'authenticity', name: 'Authenticity', description: 'Likelihood of human authorship' },
        { criterion_id: 'writing_style', name: 'Writing Style', description: 'Consistency and naturalness of writing' }
      ]
    });
    
    // Create comprehensive evaluation result
    const evaluation = {
      assignment_id: String(assignment._id),
      domain: selectedDomain,
      rubric_id: 'comprehensive_evaluation',
      criterion_scores: llmEvaluation.rubric_scores || {},
      overall_score: Object.values(llmEvaluation.rubric_scores || {}).length > 0 ?
        Object.values(llmEvaluation.rubric_scores).reduce((sum: number, score: unknown) => sum + (typeof score === 'number' ? score : 3), 0) / Object.values(llmEvaluation.rubric_scores).length : 3,
      overall_level: 'good' as const,
      rubric_feedback: formatAIFeedback(llmEvaluation.ai_feedback) || 'Comprehensive evaluation completed using LLM analysis.',
      llm_classification: llmEvaluation.classification,
      combined_analysis: extractAnalysisFromFeedback(llmEvaluation.ai_feedback)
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
    const rwu2 = req as unknown as { userId?: string };
    const evaluationRecord = new Evaluation({
      submission_id: savedSubmission._id,
      classification: evaluation.llm_classification.classification,
      confidence: evaluation.llm_classification.confidence,
      rubric_scores: evaluation.criterion_scores,
      llm_feedback: evaluation.rubric_feedback,
      // evaluated_by is optional and will be set to null if userId is not a valid ObjectId
      evaluated_by: (rwu2.userId && mongoose.Types.ObjectId.isValid(rwu2.userId)) ? new mongoose.Types.ObjectId(rwu2.userId) : null
    });

    await evaluationRecord.save();

    // Get sample submissions for comparison
    type SubmissionLike = { final_submission?: string; label_type?: string };
    type SampleSubmission = { content?: string; label_type?: string };
    const sampleSubmissions: SampleSubmission[] = (Array.isArray(assignment.submissions) ? (assignment.submissions as SubmissionLike[]) : []).map((sub) => ({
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

    return res.status(200).json({
      success: true,
      evaluation: pdfEvaluation,
      submission: {
        id: savedSubmission._id,
        student_id: savedSubmission.student_id,
        student_name: savedSubmission.student_name,
        content: savedSubmission.content,
        file_url: savedSubmission.file_url,
        status: savedSubmission.status,
        created_at: (savedSubmission as unknown as { created_at?: Date }).created_at
      },
      sample_submissions: sampleSubmissions,
      comparison: {
        total_samples: sampleSubmissions.length,
        ai_samples: sampleSubmissions.filter((s) => s.label_type === 'AI').length,
        human_samples: sampleSubmissions.filter((s) => s.label_type === 'Human').length,
        hybrid_samples: sampleSubmissions.filter((s) => s.label_type === 'Hybrid').length
      },
      message: 'PDF submission evaluated, compared, and saved successfully'
    }) as express.Response;

  } catch (error) {
    logger.error('PDF submission and comparison error:', error);

    if (req.file) {
      await pdfProcessingService.cleanupFile(req.file.filename);
    }

    return res.status(500).json({ success: false, error: 'Failed to process PDF submission and comparison' }) as express.Response;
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
  } catch (error) {
    logger.error('Get PDF submission statistics error:', error);
    res.status(500).json({ success: false, error: 'Failed to get PDF submission statistics' });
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
        logger.error('File download error:', err);
        res.status(500).json({ success: false, error: 'Failed to download file' });
      }
    });
  } catch (error) {
    logger.error('Download error:', error);
    res.status(500).json({ success: false, error: 'Failed to download file' });
  }
});

export default router;
