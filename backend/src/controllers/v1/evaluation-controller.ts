import { Request, Response } from 'express';
import { RubricEvaluationService } from '../../services/rubric-evaluation-service.js';
import logger from '../../utils/logger.js';

const rubricService = new RubricEvaluationService();

export const evaluateSubmission = async (req: Request, res: Response): Promise<void> => {
  try {
    const { submission, assignment_id, domain, student_id } = req.body;
    if (!submission || !student_id) {
      res.status(400).json({ success: false, error: 'Submission and student_id required' });
      return;
    }

    let assignment;
    if (assignment_id) {
      const { Assignment } = await import('../../models/v1/Assignment.js');
      assignment = await Assignment.findById(assignment_id);
    } else if (domain) {
      assignment = await rubricService.getRubricByDomain(domain);
    } else {
      res.status(400).json({ success: false, error: 'Either assignment_id or domain must be provided' });
      return;
    }

    if (!assignment) {
      res.status(404).json({ success: false, error: 'Assignment/rubric not found' });
      return;
    }

    const evaluation = await rubricService.evaluateSubmission(submission, assignment, student_id);
    res.json({ success: true, evaluation });
  } catch (error) {
    logger.error('Controller: evaluateSubmission error', error);
    res.status(500).json({ success: false, error: 'Failed to evaluate submission' });
  }
};

export const getAvailableRubrics = async (req: Request, res: Response): Promise<void> => {
  try {
    const rubrics = await rubricService.getAvailableRubrics();
    res.json({ success: true, rubrics });
  } catch (error) {
    logger.error('Controller: getAvailableRubrics error', error);
    res.status(500).json({ success: false, error: 'Failed to get rubrics' });
  }
};

export const getRubricByDomain = async (req: Request, res: Response): Promise<void> => {
  try {
    const { domain } = req.params;
    const rubric = await rubricService.getRubricByDomain(domain);
    if (!rubric) {
      res.status(404).json({ success: false, error: 'Rubric not found' });
      return;
    }
    res.json({ success: true, rubric });
  } catch (error) {
    logger.error('Controller: getRubricByDomain error', error);
    res.status(500).json({ success: false, error: 'Failed to get rubric' });
  }
};

export const compareSubmission = async (req: Request, res: Response): Promise<void> => {
  try {
    const { submission, domain, student_id } = req.body;

    if (!submission || !domain || !student_id) {
      res.status(400).json({ success: false, error: 'Submission, domain, and student_id are required' });
      return;
    }

    const assignment = await rubricService.getRubricByDomain(domain);
    if (!assignment) {
      res.status(404).json({ success: false, error: 'Assignment not found for this domain' });
      return;
    }

    const evaluation = await rubricService.evaluateSubmission(submission, assignment, student_id);

    type SubmissionLike = { final_submission?: string; label_type?: string };
    const sampleSubmissions = (assignment.submissions || []).map((sub: SubmissionLike) => ({
      content: sub.final_submission,
      label_type: sub.label_type
    }));

    res.json({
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
  } catch (error) {
    logger.error('Controller: compareSubmission error', error);
    res.status(500).json({ success: false, error: 'Failed to compare submission' });
  }
};

export const getStatistics = async (req: Request, res: Response): Promise<void> => {
  try {
    const rubrics = await rubricService.getAvailableRubrics();

    const statistics = {
      total_rubrics: rubrics.length,
      domains: [...new Set(rubrics.map(r => r.domain))],
      total_criteria: rubrics.reduce((sum: number, r: { criteria_count?: number }) => sum + (r.criteria_count || 0), 0),
      average_criteria_per_rubric: rubrics.length > 0 ? rubrics.reduce((sum: number, r: { criteria_count?: number }) => sum + (r.criteria_count || 0), 0) / rubrics.length : 0
    };

    res.json({ success: true, statistics });
  } catch (error) {
    logger.error('Controller: getStatistics error', error);
    res.status(500).json({ success: false, error: 'Failed to get evaluation statistics' });
  }
};

export default { evaluateSubmission, getAvailableRubrics, getRubricByDomain, compareSubmission, getStatistics };
