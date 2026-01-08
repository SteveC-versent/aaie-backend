import { Assignment, AssignmentDocument } from '../models/v1/Assignment.js';
import { JSONLoaderService } from './json-loader.js';
import { AssignmentData, AssignmentFilter, AssignmentSearchParams } from '../types/assignment.js';

export class AssignmentService {
  private jsonLoader: JSONLoaderService;

  constructor() {
    this.jsonLoader = new JSONLoaderService();
  }

  /**
   * Load assignments from JSON files and save to database
   */
  async loadAssignmentsFromJSON(): Promise<{ loaded: number; errors: string[] }> {
    try {
      const assignments = await this.jsonLoader.loadAllAssignments();
      const errors: string[] = [];
      let loaded = 0;

      for (const assignmentData of assignments) {
        try {
          // Check if assignment already exists
          const existing = await Assignment.findOne({ 
            domain: assignmentData.domain 
          });

          if (existing) {
            // Update existing assignment
            await Assignment.findByIdAndUpdate(existing._id, {
              ...assignmentData,
              isActive: true,
              updatedAt: new Date()
            });
            loaded++;
          } else {
            // Create new assignment
            const assignment = new Assignment({
              ...assignmentData,
              isActive: true,
              createdBy: 'system'
            });
            await assignment.save();
            loaded++;
          }
        } catch (error) {
          errors.push(`Failed to save assignment for domain ${assignmentData.domain}: ${error}`);
        }
      }

      return { loaded, errors };
    } catch (error) {
      throw new Error(`Failed to load assignments from JSON: ${error}`);
    }
  }

  /**
   * Get all assignments with optional filtering
   */
  async getAssignments(filter: AssignmentFilter = {}): Promise<AssignmentDocument[]> {
    try {
      const query: Record<string, unknown> = { isActive: true };

      if (filter.domain) {
        query.domain = filter.domain;
      }

      if (filter.labelType) {
        query['submissions.label_type'] = filter.labelType;
      }

      return await Assignment.find(query).sort({ createdAt: -1 });
    } catch (error) {
      throw new Error(`Failed to get assignments: ${error}`);
    }
  }

  /**
   * Get assignment by ID
   */
  async getAssignmentById(id: string): Promise<AssignmentDocument | null> {
    try {
      return await Assignment.findById(id);
    } catch (error) {
      throw new Error(`Failed to get assignment by ID: ${error}`);
    }
  }

  /**
   * Get assignments by domain
   */
  async getAssignmentsByDomain(domain: string): Promise<AssignmentDocument[]> {
    try {
      return await Assignment.find({ domain, isActive: true });
    } catch (error) {
      throw new Error(`Failed to get assignments by domain: ${error}`);
    }
  }

  /**
   * Search assignments
   */
  async searchAssignments(params: AssignmentSearchParams): Promise<{
    assignments: AssignmentDocument[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const page = params.page || 1;
      const limit = params.limit || 10;
      const skip = (page - 1) * limit;

      let query: Record<string, unknown> = { isActive: true };

      if (params.query) {
        query = {
          $and: [
            { isActive: true },
            {
              $or: [
                { domain: { $regex: params.query, $options: 'i' } },
                { prompt: { $regex: params.query, $options: 'i' } },
                { 'rubric.criteria.name': { $regex: params.query, $options: 'i' } }
              ]
            }
          ]
        };
      }

      if (params.domain) {
        query.domain = params.domain;
      }

      const [assignments, total] = await Promise.all([
        Assignment.find(query)
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
        Assignment.countDocuments(query)
      ]);

      return {
        assignments,
        total,
        page,
        limit
      };
    } catch (error) {
      throw new Error(`Failed to search assignments: ${error}`);
    }
  }

  /**
   * Get available domains
   */
  async getAvailableDomains(): Promise<string[]> {
    try {
      const domains = await Assignment.distinct('domain', { isActive: true });
      return domains.sort();
    } catch (error) {
      throw new Error(`Failed to get available domains: ${error}`);
    }
  }

  /**
   * Get assignment statistics
   */
  async getAssignmentStatistics(): Promise<{
    totalAssignments: number;
    totalSubmissions: number;
    domains: string[];
    labelTypeCounts: Record<string, number>;
  }> {
    try {
      const assignments = await Assignment.find({ isActive: true });
      
      const totalAssignments = assignments.length;
      const domains = [...new Set(assignments.map(a => a.domain).filter((d): d is string => typeof d === 'string'))];
      
      let totalSubmissions = 0;
      const labelTypeCounts: Record<string, number> = {};
      
      assignments.forEach(assignment => {
        totalSubmissions += assignment.submissions.length;
        
        assignment.submissions.forEach(submission => {
          labelTypeCounts[submission.label_type] = 
            (labelTypeCounts[submission.label_type] || 0) + 1;
        });
      });
      
      return {
        totalAssignments,
        totalSubmissions,
        domains,
        labelTypeCounts
      };
    } catch (error) {
      throw new Error(`Failed to get assignment statistics: ${error}`);
    }
  }

  /**
   * Create a new assignment
   */
  async createAssignment(assignmentData: AssignmentData, createdBy: string): Promise<AssignmentDocument> {
    try {
      const assignment = new Assignment({
        ...assignmentData,
        isActive: true,
        createdBy
      });
      
      return await assignment.save();
    } catch (error) {
      throw new Error(`Failed to create assignment: ${error}`);
    }
  }

  /**
   * Update an assignment
   */
  async updateAssignment(id: string, updateData: Partial<AssignmentData>): Promise<AssignmentDocument | null> {
    try {
      return await Assignment.findByIdAndUpdate(
        id,
        { ...updateData, updatedAt: new Date() },
        { new: true }
      );
    } catch (error) {
      throw new Error(`Failed to update assignment: ${error}`);
    }
  }

  /**
   * Delete an assignment (soft delete)
   */
  async deleteAssignment(id: string): Promise<boolean> {
    try {
      const result = await Assignment.findByIdAndUpdate(
        id,
        { isActive: false, updatedAt: new Date() }
      );
      return !!result;
    } catch (error) {
      throw new Error(`Failed to delete assignment: ${error}`);
    }
  }

  /**
   * Get submissions by label type
   */
  async getSubmissionsByLabelType(labelType: 'AI' | 'Human' | 'Hybrid'): Promise<{
    assignment: AssignmentDocument;
    submission: Record<string, unknown> & { label_type?: string };
  }[]> {
    try {
      const assignments = await Assignment.find({
        'submissions.label_type': labelType,
        isActive: true
      });

      const results: { assignment: AssignmentDocument; submission: Record<string, unknown> & { label_type?: string } }[] = [];

      assignments.forEach(assignment => {
        const subs = Array.isArray(assignment.submissions) ? assignment.submissions as unknown[] : [];
        subs
            .filter((sub): sub is Record<string, unknown> & { label_type?: string } => {
              if (typeof sub !== 'object' || sub === null) return false;
              const s = sub as Record<string, unknown>;
              return 'label_type' in s && String(s['label_type']) === labelType;
            })
            .forEach(submission => {
              results.push({ assignment, submission });
            });
      });

      return results;
    } catch (error) {
      throw new Error(`Failed to get submissions by label type: ${error}`);
    }
  }
}
