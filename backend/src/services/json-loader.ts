import fs from 'fs';
import path from 'path';
import { AssignmentData } from '../types/assignment.js';
import logger from '../utils/logger.js';

export class JSONLoaderService {
  private jsonDirectory: string;

  constructor() {
    // Path to the json files directory
    this.jsonDirectory = path.join(process.cwd(), '..', 'json files');
  }

  /**
   * Load all JSON files from the json files directory
   */
  async loadAllAssignments(): Promise<AssignmentData[]> {
    try {
      const files = fs.readdirSync(this.jsonDirectory);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      const assignments: AssignmentData[] = [];

      for (const file of jsonFiles) {
        try {
          const filePath = path.join(this.jsonDirectory, file);
          const fileContent = fs.readFileSync(filePath, 'utf-8');
          const assignmentData: AssignmentData = JSON.parse(fileContent);
          
          // Validate the structure
          if (this.validateAssignmentData(assignmentData)) {
            assignments.push(assignmentData);
          } else {
            logger.warn(`Invalid structure in file: ${file}`);
          }
        } catch (error) {
          logger.error(`Error loading file ${file}:`, error);
        }
      }

      return assignments;
    } catch (error) {
      logger.error('Error loading JSON files:', error);
      throw new Error('Failed to load assignment data from JSON files');
    }
  }

  /**
   * Load a specific assignment by domain
   */
  async loadAssignmentByDomain(domain: string): Promise<AssignmentData | null> {
    try {
      const fileName = `${domain.toLowerCase()}.json`;
      const filePath = path.join(this.jsonDirectory, fileName);
      
      if (!fs.existsSync(filePath)) {
        return null;
      }

      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const assignmentData: AssignmentData = JSON.parse(fileContent);
      
      if (this.validateAssignmentData(assignmentData)) {
        return assignmentData;
      }
      
      return null;
    } catch (error) {
      logger.error(`Error loading assignment for domain ${domain}:`, error);
      return null;
    }
  }

  /**
   * Get all available domains
   */
  async getAvailableDomains(): Promise<string[]> {
    try {
      const files = fs.readdirSync(this.jsonDirectory);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      const domains: string[] = [];
      
      for (const file of jsonFiles) {
        try {
          const filePath = path.join(this.jsonDirectory, file);
          const fileContent = fs.readFileSync(filePath, 'utf-8');
          const assignmentData: AssignmentData = JSON.parse(fileContent);
          
          if (assignmentData.domain) {
            domains.push(assignmentData.domain);
          }
        } catch (error) {
          logger.error(`Error reading domain from file ${file}:`, error);
        }
      }
      
      return domains;
    } catch (error) {
      logger.error('Error getting available domains:', error);
      return [];
    }
  }

  /**
   * Validate assignment data structure
   */
  private validateAssignmentData(data: unknown): data is AssignmentData {
    if (!data || typeof data !== 'object') return false;
    const d = data as Record<string, unknown>;
    if (typeof d.domain !== 'string') return false;
    if (typeof d.prompt !== 'string') return false;
    if (!d.rubric || typeof d.rubric !== 'object') return false;
    const rubric = d.rubric as Record<string, unknown>;
    if (typeof rubric.rubric_id !== 'string') return false;
    if (!Array.isArray(rubric.criteria)) return false;
    if (!Array.isArray(d.submissions)) return false;
    const submissions = d.submissions as unknown[];
    return submissions.every(sub => {
      if (!sub || typeof sub !== 'object') return false;
      const s = sub as Record<string, unknown>;
      return typeof s.final_submission === 'string' && typeof s.label_type === 'string' && ['AI', 'Human', 'Hybrid'].includes(String(s.label_type));
    });
  }

  /**
   * Get statistics about the loaded data
   */
  async getDataStatistics(): Promise<{
    totalAssignments: number;
    totalSubmissions: number;
    domains: string[];
    labelTypeCounts: Record<string, number>;
  }> {
    try {
      const assignments = await this.loadAllAssignments();
      
      const totalAssignments = assignments.length;
      const domains = assignments.map(a => a.domain);
      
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
      logger.error('Error getting data statistics:', error);
      throw new Error('Failed to get data statistics');
    }
  }
}
