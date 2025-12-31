/* Mapper for legacy v1/jsonToAssignment.ts to v1/Assignment.ts */

import type { AssignmentDocument } from '../../models/v1/Assignment.js';

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function toString(v: unknown): string | undefined {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  return undefined;
}

function toBoolean(v: unknown, d = true): boolean {
  return typeof v === 'boolean' ? v : d;
}

function toDate(v: unknown): Date | undefined {
  if (typeof v === 'string' || typeof v === 'number') {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }
  return undefined;
}

function mapSubmission(s: unknown): { final_submission: string; label_type: string } | undefined {
  if (!isObject(s)) return undefined;
  const final_submission = toString(s['final_submission']) ?? toString(s['content']) ?? toString(s['text']) ?? '';
  const label_type = toString(s['label_type']) ?? toString(s['labelType']) ?? 'Human';
  return { final_submission, label_type };
}

// Map legacy JSONAssignment/import shape to canonical Assignment shape
export function mapJsonToAssignment(json: unknown): Partial<AssignmentDocument> {
  if (!isObject(json)) return {};

  const prompt = toString(json.prompt) ?? toString(json['prompt_text']) ?? toString(json.promptText) ?? '';

  const rubric: unknown | null = json.rubric ?? json['rubric_criteria'] ?? null;

  const submissions = Array.isArray(json.submissions)
    ? json.submissions
        .map(mapSubmission)
        .filter((s): s is { final_submission: string; label_type: string } => typeof s !== 'undefined')
    : [];

  const mappedRecord: Record<string, unknown> = {
    domain: toString(json.domain) ?? toString(json.title) ?? '',
    prompt,
    rubric,
    submissions,
    isActive: toBoolean(json.isActive, true),
    createdBy: toString(json.createdBy) ?? toString(json.created_by) ?? 'migration',
    // preserve optional UI/server fields if present (typed as unknown)
    title: toString(json.title),
    unit_code: toString(json.unit_code),
    description: toString(json.description),
    due_at: toDate(json.due_at),
    owner_id: toString(json.owner_id),
    prompt_text: toString(json['prompt_text']),
    rubric_criteria: json['rubric_criteria'],
    isPublished: typeof json.isPublished === 'boolean' ? json.isPublished : undefined,
    maxSubmissions: typeof json.maxSubmissions === 'number' ? json.maxSubmissions : undefined,
    status: toString(json.status)
  };

  return mappedRecord as Partial<AssignmentDocument>;
}

export default mapJsonToAssignment;
