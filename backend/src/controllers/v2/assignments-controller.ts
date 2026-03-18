import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import AssignmentV2 from '../../models/v2/Assignment.js';
import SubmissionV2 from '../../models/v2/Submission.js';
import logger from '../../utils/logger.js';

import type {
  AssignmentCreateDTO,
  AssignmentListQueryDTO,
  AssignmentUpdateDTO,
} from '../../types/dto/v2/assignment.js';

type AuthUser = { userId: string; role?: string };

type RequestWithUser = Request & { user?: AuthUser };
type RequestWithValidatedBody = Request & { validatedBody?: unknown };
type RequestWithValidatedQuery = Request & { validatedQuery?: unknown };

type LeanDoc = Record<string, unknown>;

type AssignmentResponseV2 = {
  id: string;
  title: string;
  unit_code: string;
  due_at: string;
  description: string;
  domain: string;
  rubric: unknown;
  created_at: string;
};

const getAuthUser = (req: Request): AuthUser | undefined => (req as RequestWithUser).user;

const toISO = (d: unknown): string => {
  const date = d instanceof Date ? d : new Date(String(d));
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
};

const normalizeAssignmentResponse = (doc: LeanDoc): AssignmentResponseV2 => {
  const created = doc['createdAt'] ?? doc['created_at'] ?? doc['created'];
  return {
    id: String(doc['_id'] ?? ''),
    title: String(doc['title'] ?? ''),
    unit_code: String(doc['unit_code'] ?? ''),
    due_at: toISO(doc['due_at'] ?? doc['due_date']),
    description: String(doc['description'] ?? ''),
    domain: String(doc['domain'] ?? ''),
    rubric: doc['rubric'],
    created_at: toISO(created),
  };
};

const SORT_FIELD_MAP: Record<string, string> = {
  created_at: 'createdAt',
  due_at: 'due_at',
  due_date: 'due_at',
  title: 'title',
};


// POST /v2/assignments
export const createAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (authUser.role !== 'admin' && authUser.role !== 'educator') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const body = (req as RequestWithValidatedBody).validatedBody as unknown as AssignmentCreateDTO;
    const description = body.description ?? body.assignment_description ?? '';
    const dueRaw = body.due_at ?? body.due_date; //const dueRaw = (body as unknown as { due_at?: string }).due_at ?? body.due_date;

    const created = await AssignmentV2.create({
      title: body.title,
      unit_code: body.unit_code,
      due_at: new Date(dueRaw!),
      description,
      domain: body.domain,
      rubric: body.rubric,
      metadata: body.metadata ?? undefined,
      owner_id: authUser.userId,
      isPublished: true,
    });

    const createdObj = created.toObject() as unknown as LeanDoc;

    res.status(201).json({
      success: true,
      assignment: normalizeAssignmentResponse(createdObj),
    });
  } catch (err) {
    logger.error('createAssignment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /v2/assignments
export const listAssignments = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (authUser.role !== 'admin' && authUser.role !== 'educator') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const q = (req as RequestWithValidatedQuery).validatedQuery as unknown as AssignmentListQueryDTO;

    const filter: Record<string, unknown> = {};

    // educators only see their own assignments
    if (authUser.role !== 'admin') {
      filter.owner_id = authUser.userId;
    }

    if (q.domain) filter.domain = q.domain;
    if (q.active !== undefined) filter.isPublished = q.active;
    if (q.stud_mode !== undefined) filter['metadata.stud_mode'] = q.stud_mode;

    const sortField = SORT_FIELD_MAP[q.sort_by] ?? 'createdAt';
    const sortDir = q.sort_order === 'asc' ? 1 : -1;

    const docs = (await AssignmentV2.find(filter)
      .sort({ [sortField]: sortDir })
      .lean()) as unknown as LeanDoc[];

    const assignments = docs.map((d) => normalizeAssignmentResponse(d));

    res.status(200).json({ items: assignments });
  } catch (err) {
    logger.error('listAssignments error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /v2/assignments/:id
export const getAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (authUser.role !== 'admin' && authUser.role !== 'educator') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const assignmentId = req.params.id;
    const doc = (await AssignmentV2.findById(assignmentId).lean()) as unknown as LeanDoc | null;

    if (!doc) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    // educators can only read their own
    if (authUser.role !== 'admin') {
      const d = doc as unknown as Record<string, unknown>;
      const ownerVal = d['owner_id'];
      const isOwner = ownerVal ? String(ownerVal) === authUser.userId : false;
      if (!isOwner) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }
    }

    const base = normalizeAssignmentResponse(doc);
    const d = doc as unknown as Record<string, unknown>;

    res.status(200).json({
      assignment: {
        ...base,
        assignment_description: base.description,
        metadata: d['metadata'],
        active: Boolean(d['isPublished']),
        updated_at: toISO(d['updatedAt'] ?? d['updated_at']),
      },
    });
  } catch (err) {
    logger.error('getAssignment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// PUT /v2/assignments/:id
export const updateAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (authUser.role !== 'admin' && authUser.role !== 'educator') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const assignmentId = req.params.id;
    const assignment = await AssignmentV2.findById(assignmentId);

    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    // RBAC: only owner or admin
    const ownerId = (assignment as unknown as { owner_id?: unknown }).owner_id;
    const isAdmin = authUser.role === 'admin';
    const isOwner = String(ownerId) === authUser.userId;
    if (!isAdmin && !isOwner) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const patch = (req as RequestWithValidatedBody).validatedBody as unknown as AssignmentUpdateDTO;

    // Apply updates
    if (patch.title !== undefined) assignment.title = patch.title;
    if (patch.unit_code !== undefined) assignment.unit_code = patch.unit_code;
    if (patch.due_at !== undefined) assignment.due_at = new Date(patch.due_at);
    else if (patch.due_date !== undefined) assignment.due_at = new Date(patch.due_date);
    if (patch.domain !== undefined) assignment.domain = patch.domain;
    if (patch.metadata !== undefined) assignment.metadata = patch.metadata;

    // Description mapping
    if (patch.assignment_description !== undefined) {
      assignment.description = patch.assignment_description;
    } else if (patch.description !== undefined) {
      assignment.description = patch.description;
    }

    // Rubric
    const rubricChanged = patch.rubric !== undefined;
    if (rubricChanged) {
      assignment.rubric = patch.rubric!;
      assignment.rubric_snapshot = patch.rubric!;
      assignment.rubric_version = (assignment.rubric_version ?? 0) + 1;
    }

    await assignment.save();

    const updatedDoc = assignment.toObject() as unknown as LeanDoc;

    const d = updatedDoc as unknown as Record<string, unknown>;
    const base = normalizeAssignmentResponse(d);

    res.status(200).json({
      success: true,
      assignment: {
        ...base,
        assignment_description: base.description,
        metadata: d.metadata,
        active: Boolean(d.isPublished),
        updated_at: toISO(d.updatedAt ?? d.updated_at),
      },
    });
  } catch (err) {
    logger.error('updateAssignment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /v2/assignments/:id
export const deleteAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (authUser.role !== 'admin' && authUser.role !== 'educator') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const assignmentId = req.params.id;
    const assignment = await AssignmentV2.findById(assignmentId);

    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    // RBAC: only owner or admin
    const ownerId = (assignment as unknown as { owner_id?: unknown }).owner_id;
    const isAdmin = authUser.role === 'admin';
    const isOwner = String(ownerId) === authUser.userId;
    if (!isAdmin && !isOwner) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    // Check if submissions exist
    const submissionCount = await SubmissionV2.countDocuments({ assignment_id: new Types.ObjectId(assignmentId) });
    if (submissionCount > 0) {
      res.status(409).json({ error: 'Cannot delete assignment with existing submissions' });
      return;
    }

    await AssignmentV2.findByIdAndDelete(assignmentId);

    res.status(204).send();
  } catch (err) {
    logger.error('deleteAssignment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
