import fs from 'fs';
import path from 'path';
export class JSONLoaderService {
    constructor() {
        // Path to the json files directory
        this.jsonDirectory = path.join(process.cwd(), '..', 'json files');
    }
    /**
     * Load all JSON files from the json files directory
     */
    async loadAllAssignments() {
        try {
            const files = fs.readdirSync(this.jsonDirectory);
            const jsonFiles = files.filter(file => file.endsWith('.json'));
            const assignments = [];
            for (const file of jsonFiles) {
                try {
                    const filePath = path.join(this.jsonDirectory, file);
                    const fileContent = fs.readFileSync(filePath, 'utf-8');
                    const assignmentData = JSON.parse(fileContent);
                    // Validate the structure
                    if (this.validateAssignmentData(assignmentData)) {
                        assignments.push(assignmentData);
                    }
                    else {
                        console.warn(`Invalid structure in file: ${file}`);
                    }
                }
                catch (error) {
                    console.error(`Error loading file ${file}:`, error);
                }
            }
            return assignments;
        }
        catch (error) {
            console.error('Error loading JSON files:', error);
            throw new Error('Failed to load assignment data from JSON files');
        }
    }
    /**
     * Load a specific assignment by domain
     */
    async loadAssignmentByDomain(domain) {
        try {
            const fileName = `${domain.toLowerCase()}.json`;
            const filePath = path.join(this.jsonDirectory, fileName);
            if (!fs.existsSync(filePath)) {
                return null;
            }
            const fileContent = fs.readFileSync(filePath, 'utf-8');
            const assignmentData = JSON.parse(fileContent);
            if (this.validateAssignmentData(assignmentData)) {
                return assignmentData;
            }
            return null;
        }
        catch (error) {
            console.error(`Error loading assignment for domain ${domain}:`, error);
            return null;
        }
    }
    /**
     * Get all available domains
     */
    async getAvailableDomains() {
        try {
            const files = fs.readdirSync(this.jsonDirectory);
            const jsonFiles = files.filter(file => file.endsWith('.json'));
            const domains = [];
            for (const file of jsonFiles) {
                try {
                    const filePath = path.join(this.jsonDirectory, file);
                    const fileContent = fs.readFileSync(filePath, 'utf-8');
                    const assignmentData = JSON.parse(fileContent);
                    if (assignmentData.domain) {
                        domains.push(assignmentData.domain);
                    }
                }
                catch (error) {
                    console.error(`Error reading domain from file ${file}:`, error);
                }
            }
            return domains;
        }
        catch (error) {
            console.error('Error getting available domains:', error);
            return [];
        }
    }
    /**
     * Validate assignment data structure
     */
    validateAssignmentData(data) {
        return (data &&
            typeof data.domain === 'string' &&
            typeof data.prompt === 'string' &&
            data.rubric &&
            typeof data.rubric.rubric_id === 'string' &&
            Array.isArray(data.rubric.criteria) &&
            Array.isArray(data.submissions) &&
            data.submissions.every((sub) => typeof sub.final_submission === 'string' &&
                ['AI', 'Human', 'Hybrid'].includes(sub.label_type)));
    }
    /**
     * Get statistics about the loaded data
     */
    async getDataStatistics() {
        try {
            const assignments = await this.loadAllAssignments();
            const totalAssignments = assignments.length;
            const domains = assignments.map(a => a.domain);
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
            console.error('Error getting data statistics:', error);
            throw new Error('Failed to get data statistics');
        }
    }
}
