import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { AssignmentService } from '../../services/assignment-service.js';
//import { AssignmentFilter } from '../../types/assignment.js';
import logger from '../../utils/logger.js';
import { Assignment, Submission, Evaluation, File } from '../../models/v1/index.js';
import { aiService } from '../../ai-service.js';

const assignmentService = new AssignmentService();

type RequestWithUser = Request & { userId?: string; user?: { userId?: string } };

export const loadFromJson = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await assignmentService.loadAssignmentsFromJSON();
    res.json({ success: true, ...result });
  } catch (error) {
    logger.error('Controller: loadFromJson error', error);
    res.status(500).json({ success: false, error: 'Failed to load assignments' });
  }
};

export const getAssignments = async (req: Request, res: Response): Promise<void> => {
  try {
    const r = req as RequestWithUser;
    const { status } = req.query;

    // Build filter object and enforce owner scope like inline handlers
    const filter: Record<string, unknown> = { owner_id: r.user!.userId };
    if (status) filter.status = status;

    const assignments = await Assignment.find(filter).sort({ created_at: -1 });

    const withCounts = await Promise.all(assignments.map(async (a) => {
      const count = await Submission.countDocuments({ assignment_id: a._id });
      const assignment = a.toObject();
      return {
        ...assignment,
        id: assignment._id,
        submissionCount: count
      };
    }));

    res.json(withCounts);
  } catch (error) {
    logger.error('Controller: getAssignments error', error);
    res.status(500).json({ success: false, error: 'Failed to get assignments' });
  }
};

export const searchAssignments = async (req: Request, res: Response): Promise<void> => {
  try {
    const { query, domain, page, limit } = req.query;
    const params = {
      query: query as string,
      domain: domain as string,
      page: page ? parseInt(page as string) : 1,
      limit: limit ? parseInt(limit as string) : 10
    };
    const result = await assignmentService.searchAssignments(params);
    res.json({ success: true, ...result });
  } catch (error) {
    logger.error('Controller: searchAssignments error', error);
    res.status(500).json({ success: false, error: 'Failed to search assignments' });
  }
};

export const getDomains = async (req: Request, res: Response): Promise<void> => {
  try {
    const domains = await assignmentService.getAvailableDomains();
    res.json({ success: true, domains });
  } catch (error) {
    logger.error('Controller: getDomains error', error);
    res.status(500).json({ success: false, error: 'Failed to get domains' });
  }
};

export const getStatistics = async (req: Request, res: Response): Promise<void> => {
  try {
    const statistics = await assignmentService.getAssignmentStatistics();
    res.json({ success: true, statistics });
  } catch (error) {
    logger.error('Controller: getStatistics error', error);
    res.status(500).json({ success: false, error: 'Failed to get statistics' });
  }
};

export const getAssignmentsByDomain = async (req: Request, res: Response): Promise<void> => {
  try {
    const { domain } = req.params;
    const assignments = await Assignment.find({ domain, isActive: true }).sort({ created_at: -1 });

    const withCounts = await Promise.all(assignments.map(async (a) => {
      const count = await Submission.countDocuments({ assignment_id: a._id });
      const assignment = a.toObject();
      return {
        ...assignment,
        id: assignment._id,
        submissionCount: count
      };
    }));

    res.json(withCounts);
  } catch (error) {
    logger.error('Controller: getAssignmentsByDomain error', error);
    res.status(500).json({ success: false, error: 'Failed to get assignments by domain' });
  }
};

export const getAssignmentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const r = req as RequestWithUser;
    const assignment = await Assignment.findOne({ _id: id, owner_id: r.user!.userId });
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    const submissionCount = await Submission.countDocuments({ assignment_id: assignment._id });
    const assignmentData = assignment.toObject();
    res.json({
      ...assignmentData,
      id: assignmentData._id,
      submissionCount: submissionCount
    });
  } catch (error) {
    logger.error('Controller: getAssignmentById error', error);
    res.status(500).json({ success: false, error: 'Failed to get assignment' });
  }
};

export const getSubmissionsByLabelType = async (req: Request, res: Response): Promise<void> => {
  try {
    const { labelType } = req.params;
    if (!['AI', 'Human', 'Hybrid'].includes(labelType)) {
      res.status(400).json({ success: false, error: 'Invalid label type' });
      return;
    }
    const submissions = await assignmentService.getSubmissionsByLabelType(labelType as 'AI' | 'Human' | 'Hybrid');
    res.json({ success: true, submissions });
  } catch (error) {
    logger.error('Controller: getSubmissionsByLabelType error', error);
    res.status(500).json({ success: false, error: 'Failed to get submissions' });
  }
};

export const createAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, unit_code, description, due_at, prompt_text, rubric_criteria } = req.body as Record<string, unknown>;

    if (!title || !unit_code || !due_at) {
      res.status(400).json({ error: 'Title, unit code, and due date are required' });
      return;
    }

    const r = req as RequestWithUser;
    const assignment = await Assignment.create({
      domain: title ?? '',
      prompt: prompt_text ?? title ?? '',
      rubric: rubric_criteria ?? { rubric_id: 'default_rubric', criteria: [] },
      createdBy: r.user!.userId,
      title,
      unit_code,
      description,
      due_at,
      owner_id: r.user!.userId,
      prompt_text,
      rubric_criteria
    });

    const assignmentData = assignment.toObject();
    res.status(201).json({ ...assignmentData, id: assignmentData._id });
  } catch (error) {
    logger.error('Controller: createAssignment error', error);
    res.status(500).json({ success: false, error: 'Failed to create assignment' });
  }
};

export const updateAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const r = req as RequestWithUser;
    const updateData = req.body;
    const assignment = await Assignment.findOneAndUpdate(
      { _id: id, owner_id: r.user!.userId },
      updateData,
      { new: true }
    );

    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    const assignmentData = assignment.toObject();
    res.json({ ...assignmentData, id: assignmentData._id });
  } catch (error) {
    logger.error('Controller: updateAssignment error', error);
    res.status(500).json({ success: false, error: 'Failed to update assignment' });
  }
};

export const deleteAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const r = req as RequestWithUser;
    const assignment = await Assignment.findOneAndDelete({ _id: id, owner_id: r.user!.userId });

    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    const submissions = await Submission.find({ assignment_id: id });
    const submissionIds = submissions.map(s => s._id);

    await Evaluation.deleteMany({ submission_id: { $in: submissionIds } });
    await Submission.deleteMany({ assignment_id: id });
    await File.deleteMany({ assignment_id: id });

    res.status(204).end();
  } catch (error) {
    logger.error('Controller: deleteAssignment error', error);
    res.status(500).json({ success: false, error: 'Failed to delete assignment' });
  }
};

export const submitAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { student_id, student_name, content, domain, file_url, chat_log } = req.body as Record<string, unknown>;
    const { id } = req.params;

    if (!student_id || !content) {
      res.status(400).json({ error: 'Student ID and content are required' });
      return;
    }

    const r = req as RequestWithUser;
    const assignment = await Assignment.findOne({ _id: id, owner_id: r.user!.userId });
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    const submission = await Submission.create({
      assignment_id: new mongoose.Types.ObjectId(id),
      student_id,
      student_name,
      content,
      file_url,
      chat_log,
      prompt_text: assignment.prompt_text,
      status: 'submitted',
      submitted_at: new Date()
    });

    // Run LLM evaluation
    try {
      const validDomains = ['accounting', 'engineering', 'it', 'psychology', 'teaching'];
      const selectedDomain = domain && validDomains.includes(String(domain).toLowerCase())
        ? String(domain).toLowerCase()
        : (assignment.unit_code && validDomains.includes(String(assignment.unit_code).toLowerCase())
          ? String(assignment.unit_code).toLowerCase()
          : 'accounting');

      const submissionContent = typeof content === 'string' ? content : '';
      const aiEvaluation = await aiService.evaluateSubmission(submissionContent, selectedDomain, 'Evaluate this submission for quality and authenticity', {
        rubric_id: 'comprehensive_evaluation',
        criteria: [
          { criterion_id: 'content_quality', name: 'Content Quality', description: 'Overall quality of content' },
          { criterion_id: 'authenticity', name: 'Authenticity', description: 'Likelihood of human authorship' },
          { criterion_id: 'writing_style', name: 'Writing Style', description: 'Consistency and naturalness of writing' }
        ]
      });

      const evaluation = {
        submission_id: submission._id,
        classification: aiEvaluation.classification.classification,
        confidence: aiEvaluation.classification.confidence,
        rubric_scores: aiEvaluation.rubric_scores,
        llm_feedback: aiEvaluation.ai_feedback,
        evaluated_by: r.user!.userId,
        evaluation_history: [{
          timestamp: new Date(),
          classification: aiEvaluation.classification.classification,
          confidence: aiEvaluation.classification.confidence,
          rubric_scores: aiEvaluation.rubric_scores,
          llm_feedback: aiEvaluation.ai_feedback
        }]
      };

      await Evaluation.create(evaluation as unknown as Record<string, unknown>);
    } catch (error) {
      logger.error('LLM evaluation failed:', error);
      await Evaluation.create({
        submission_id: submission._id,
        classification: 'Human',
        confidence: 0.7,
        rubric_scores: { conceptual: 3, application: 3, evaluation: 3, writing: 3 },
        llm_feedback: 'Evaluation pending. Please review manually.',
        evaluated_by: r.user!.userId,
        evaluation_history: []
      } as unknown as Record<string, unknown>);
    }

    const submissionData = submission.toObject();
    res.status(201).json({ ...submissionData, id: submissionData._id });
  } catch (error) {
    logger.error('Submit assignment error:', error);
    res.status(500).json({ error: 'Failed to submit assignment' });
  }
};

export default {
  loadFromJson,
  getAssignments,
  searchAssignments,
  getDomains,
  getStatistics,
  getAssignmentsByDomain,
  getAssignmentById,
  getSubmissionsByLabelType,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment
};
