import { Request, Response } from 'express';
import { AssignmentService } from '../../services/assignment-service.js';
import { AssignmentFilter } from '../../types/assignment.js';
import logger from '../../utils/logger.js';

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
    const { domain, labelType } = req.query;
    const filter: AssignmentFilter = {};
    if (domain) filter.domain = domain as string;
    if (labelType && ['AI', 'Human', 'Hybrid'].includes(labelType as string)) {
      filter.labelType = labelType as 'AI' | 'Human' | 'Hybrid';
    }
    const assignments = await assignmentService.getAssignments(filter);
    res.json({ success: true, assignments });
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
    const assignments = await assignmentService.getAssignmentsByDomain(domain);
    res.json({ success: true, assignments });
  } catch (error) {
    logger.error('Controller: getAssignmentsByDomain error', error);
    res.status(500).json({ success: false, error: 'Failed to get assignments by domain' });
  }
};

export const getAssignmentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const assignment = await assignmentService.getAssignmentById(id);
    if (!assignment) {
      res.status(404).json({ success: false, error: 'Assignment not found' });
      return;
    }
    res.json({ success: true, assignment });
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
    const assignmentData = req.body;
    const r = req as RequestWithUser;
    const createdBy = r.userId || r.user?.userId || 'system';
    const assignment = await assignmentService.createAssignment(assignmentData, createdBy);
    res.status(201).json({ success: true, assignment });
  } catch (error) {
    logger.error('Controller: createAssignment error', error);
    res.status(500).json({ success: false, error: 'Failed to create assignment' });
  }
};

export const updateAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const assignment = await assignmentService.updateAssignment(id, updateData);
    if (!assignment) {
      res.status(404).json({ success: false, error: 'Assignment not found' });
      return;
    }
    res.json({ success: true, assignment });
  } catch (error) {
    logger.error('Controller: updateAssignment error', error);
    res.status(500).json({ success: false, error: 'Failed to update assignment' });
  }
};

export const deleteAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deleted = await assignmentService.deleteAssignment(id);
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Assignment not found' });
      return;
    }
    res.json({ success: true, message: 'Assignment deleted successfully' });
  } catch (error) {
    logger.error('Controller: deleteAssignment error', error);
    res.status(500).json({ success: false, error: 'Failed to delete assignment' });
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
  deleteAssignment
};
