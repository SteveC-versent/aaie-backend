export interface PerformanceDescriptors {
  excellent: string;
  good: string;
  average: string;
  needs_improvement: string;
  poor: string;
}

export interface Criterion {
  criterion_id: string;
  name: string;
  description: string;
  performance_descriptors: PerformanceDescriptors;
}

export interface Rubric {
  rubric_id: string;
  criteria: Criterion[];
}

export interface Submission {
  final_submission: string;
  label_type: 'AI' | 'Human' | 'Hybrid';
}

export interface AssignmentData {
  domain: string;
  prompt: string;
  rubric: Rubric;
  submissions: Submission[];
}

export interface Assignment extends AssignmentData {
  _id?: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  createdBy: string;
}

export interface AssignmentFilter {
  domain?: string;
  labelType?: 'AI' | 'Human' | 'Hybrid';
  isActive?: boolean;
}

export interface AssignmentSearchParams {
  query?: string;
  domain?: string;
  page?: number;
  limit?: number;
}
