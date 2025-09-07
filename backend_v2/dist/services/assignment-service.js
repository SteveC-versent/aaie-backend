import { JSONAssignment } from '../models/Assignment.js';
import { JSONLoaderService } from './json-loader.js';
export class AssignmentService {
    constructor() {
        this.jsonLoader = new JSONLoaderService();
    }
    /**
     * Load assignments from JSON files and save to database
     */
    async loadAssignmentsFromJSON() {
        try {
            const assignments = await this.jsonLoader.loadAllAssignments();
            const errors = [];
            let loaded = 0;
            for (const assignmentData of assignments) {
                try {
                    // Check if assignment already exists
                    const existing = await JSONAssignment.findOne({
                        domain: assignmentData.domain
                    });
                    if (existing) {
                        // Update existing assignment
                        await JSONAssignment.findByIdAndUpdate(existing._id, {
                            ...assignmentData,
                            isActive: true,
                            updatedAt: new Date()
                        });
                        loaded++;
                    }
                    else {
                        // Create new assignment
                        const assignment = new JSONAssignment({
                            ...assignmentData,
                            isActive: true,
                            createdBy: 'system'
                        });
                        await assignment.save();
                        loaded++;
                    }
                }
                catch (error) {
                    errors.push(`Failed to save assignment for domain ${assignmentData.domain}: ${error}`);
                }
            }
            return { loaded, errors };
        }
        catch (error) {
            throw new Error(`Failed to load assignments from JSON: ${error}`);
        }
    }
    /**
     * Get all assignments with optional filtering
     */
    async getAssignments(filter = {}) {
        try {
            const query = { isActive: true };
            if (filter.domain) {
                query.domain = filter.domain;
            }
            if (filter.labelType) {
                query['submissions.label_type'] = filter.labelType;
            }
            return await JSONAssignment.find(query).sort({ createdAt: -1 });
        }
        catch (error) {
            throw new Error(`Failed to get assignments: ${error}`);
        }
    }
    /**
     * Get assignment by ID
     */
    async getAssignmentById(id) {
        try {
            return await JSONAssignment.findById(id);
        }
        catch (error) {
            throw new Error(`Failed to get assignment by ID: ${error}`);
        }
    }
    /**
     * Get assignments by domain
     */
    async getAssignmentsByDomain(domain) {
        try {
            return await JSONAssignment.find({ domain, isActive: true });
        }
        catch (error) {
            throw new Error(`Failed to get assignments by domain: ${error}`);
        }
    }
    /**
     * Search assignments
     */
    async searchAssignments(params) {
        try {
            const page = params.page || 1;
            const limit = params.limit || 10;
            const skip = (page - 1) * limit;
            let query = { isActive: true };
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
                JSONAssignment.find(query)
                    .skip(skip)
                    .limit(limit)
                    .sort({ createdAt: -1 }),
                JSONAssignment.countDocuments(query)
            ]);
            return {
                assignments,
                total,
                page,
                limit
            };
        }
        catch (error) {
            throw new Error(`Failed to search assignments: ${error}`);
        }
    }
    /**
     * Get available domains
     */
    async getAvailableDomains() {
        try {
            const domains = await JSONAssignment.distinct('domain', { isActive: true });
            return domains.sort();
        }
        catch (error) {
            throw new Error(`Failed to get available domains: ${error}`);
        }
    }
    /**
     * Get assignment statistics
     */
    async getAssignmentStatistics() {
        try {
            const assignments = await JSONAssignment.find({ isActive: true });
            const totalAssignments = assignments.length;
            const domains = [...new Set(assignments.map(a => a.domain))];
            let totalSubmissions = 0;
            const labelTypeCounts = {};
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
        }
        catch (error) {
            throw new Error(`Failed to get assignment statistics: ${error}`);
        }
    }
    /**
     * Create a new assignment
     */
    async createAssignment(assignmentData, createdBy) {
        try {
            const assignment = new JSONAssignment({
                ...assignmentData,
                isActive: true,
                createdBy
            });
            return await assignment.save();
        }
        catch (error) {
            throw new Error(`Failed to create assignment: ${error}`);
        }
    }
    /**
     * Update an assignment
     */
    async updateAssignment(id, updateData) {
        try {
            return await JSONAssignment.findByIdAndUpdate(id, { ...updateData, updatedAt: new Date() }, { new: true });
        }
        catch (error) {
            throw new Error(`Failed to update assignment: ${error}`);
        }
    }
    /**
     * Delete an assignment (soft delete)
     */
    async deleteAssignment(id) {
        try {
            const result = await JSONAssignment.findByIdAndUpdate(id, { isActive: false, updatedAt: new Date() });
            return !!result;
        }
        catch (error) {
            throw new Error(`Failed to delete assignment: ${error}`);
        }
    }
    /**
     * Get submissions by label type
     */
    async getSubmissionsByLabelType(labelType) {
        try {
            const assignments = await JSONAssignment.find({
                'submissions.label_type': labelType,
                isActive: true
            });
            const results = [];
            assignments.forEach(assignment => {
                assignment.submissions
                    .filter(sub => sub.label_type === labelType)
                    .forEach(submission => {
                    results.push({ assignment, submission });
                });
            });
            return results;
        }
        catch (error) {
            throw new Error(`Failed to get submissions by label type: ${error}`);
        }
    }
}
