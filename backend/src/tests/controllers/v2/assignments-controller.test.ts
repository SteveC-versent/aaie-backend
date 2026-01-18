import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import * as assignmentsController from '../../../controllers/v2/assignments-controller.js';
import AssignmentV2 from '../../../models/v2/Assignment.js';
import SubmissionV2 from '../../../models/v2/Submission.js';

// Mock the models
vi.mock('../../../models/v2/Assignment.js');
vi.mock('../../../models/v2/Submission.js');
vi.mock('../../../utils/logger.js', () => ({
  default: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
}));

type MockRequest = Partial<Request> & {
  user?: { userId: string; role?: string };
  validatedBody?: Record<string, unknown>;
  validatedQuery?: Record<string, unknown>;
  params?: Record<string, string>;
};

type MockResponse = Partial<Response> & {
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
  send: ReturnType<typeof vi.fn>;
};

const createMockRequest = (overrides: MockRequest = {}): MockRequest => ({
  user: { userId: '507f1f77bcf86cd799439011', role: 'educator' },
  params: {},
  validatedBody: {},
  validatedQuery: {},
  ...overrides,
});

const createMockResponse = (): MockResponse => {
  const res: MockResponse = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis(),
  };
  return res;
};

describe('Assignment V2 Controller - Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('updateAssignment', () => {
    it('should return 200 and update assignment when owner updates', async () => {
      const assignmentId = new Types.ObjectId().toString();
      const ownerId = new Types.ObjectId().toString();

      const mockAssignment = {
        _id: assignmentId,
        title: 'Original Title',
        unit_code: 'CS101',
        due_at: new Date('2024-12-31'),
        description: 'Original description',
        domain: 'Computer Science',
        rubric: { criteria: [] },
        rubric_version: 1,
        owner_id: new Types.ObjectId(ownerId),
        createdAt: new Date('2024-01-01'),
        save: vi.fn().mockResolvedValue(true),
        toObject: vi.fn().mockReturnValue({
          _id: assignmentId,
          title: 'Updated Title',
          unit_code: 'CS101',
          due_at: new Date('2025-01-15'),
          description: 'Original description',
          domain: 'Computer Science',
          rubric: { criteria: [] },
          createdAt: new Date('2024-01-01'),
        }),
      };

      vi.mocked(AssignmentV2.findById).mockResolvedValue(mockAssignment as any);

      const req = createMockRequest({
        user: { userId: ownerId, role: 'educator' },
        params: { id: assignmentId },
        validatedBody: {
          title: 'Updated Title',
          due_at: '2025-01-15T23:59:59Z',
        },
      });

      const res = createMockResponse();

      await assignmentsController.updateAssignment(req as Request, res as Response);

      expect(mockAssignment.save).toHaveBeenCalled();
      expect(mockAssignment.title).toBe('Updated Title');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          assignment: expect.objectContaining({
            title: 'Updated Title',
          }),
        })
      );
    });

    it('should return 403 when non-owner educator tries to update', async () => {
      const assignmentId = new Types.ObjectId().toString();
      const ownerId = new Types.ObjectId().toString();
      const differentUserId = new Types.ObjectId().toString();

      const mockAssignment = {
        _id: assignmentId,
        owner_id: new Types.ObjectId(ownerId),
      };

      vi.mocked(AssignmentV2.findById).mockResolvedValue(mockAssignment as any);

      const req = createMockRequest({
        user: { userId: differentUserId, role: 'educator' },
        params: { id: assignmentId },
        validatedBody: { title: 'Updated Title' },
      });

      const res = createMockResponse();

      await assignmentsController.updateAssignment(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ error: 'Forbidden' });
    });

    it('should return 404 when assignment not found', async () => {
      vi.mocked(AssignmentV2.findById).mockResolvedValue(null);

      const req = createMockRequest({
        params: { id: new Types.ObjectId().toString() },
        validatedBody: { title: 'Updated' },
      });

      const res = createMockResponse();

      await assignmentsController.updateAssignment(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ error: 'Assignment not found' });
    });
  });

  describe('deleteAssignment', () => {
    it('should return 204 when valid deletion with no submissions', async () => {
      const assignmentId = new Types.ObjectId().toString();
      const ownerId = new Types.ObjectId().toString();

      const mockAssignment = {
        _id: assignmentId,
        owner_id: new Types.ObjectId(ownerId),
      };

      vi.mocked(AssignmentV2.findById).mockResolvedValue(mockAssignment as any);
      vi.mocked(AssignmentV2.findByIdAndDelete).mockResolvedValue(mockAssignment as any);
      vi.mocked(SubmissionV2.countDocuments).mockResolvedValue(0);

      const req = createMockRequest({
        user: { userId: ownerId, role: 'educator' },
        params: { id: assignmentId },
      });

      const res = createMockResponse();

      await assignmentsController.deleteAssignment(req as Request, res as Response);

      expect(SubmissionV2.countDocuments).toHaveBeenCalledWith({
        assignment_id: expect.any(Types.ObjectId),
      });
      expect(AssignmentV2.findByIdAndDelete).toHaveBeenCalledWith(assignmentId);
      expect(res.status).toHaveBeenCalledWith(204);
      expect(res.send).toHaveBeenCalled();
    });

    it('should return 409 when assignment has submissions', async () => {
      const assignmentId = new Types.ObjectId().toString();
      const ownerId = new Types.ObjectId().toString();

      const mockAssignment = {
        _id: assignmentId,
        owner_id: new Types.ObjectId(ownerId),
      };

      vi.mocked(AssignmentV2.findById).mockResolvedValue(mockAssignment as any);
      vi.mocked(SubmissionV2.countDocuments).mockResolvedValue(5);

      const req = createMockRequest({
        user: { userId: ownerId, role: 'educator' },
        params: { id: assignmentId },
      });

      const res = createMockResponse();

      await assignmentsController.deleteAssignment(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Cannot delete assignment with existing submissions',
      });
    });

    it('should return 403 when non-owner educator tries to delete', async () => {
      const assignmentId = new Types.ObjectId().toString();
      const ownerId = new Types.ObjectId().toString();
      const differentUserId = new Types.ObjectId().toString();

      const mockAssignment = {
        _id: assignmentId,
        owner_id: new Types.ObjectId(ownerId),
      };

      vi.mocked(AssignmentV2.findById).mockResolvedValue(mockAssignment as any);

      const req = createMockRequest({
        user: { userId: differentUserId, role: 'educator' },
        params: { id: assignmentId },
      });

      const res = createMockResponse();

      await assignmentsController.deleteAssignment(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ error: 'Forbidden' });
    });

    it('should return 404 when assignment not found', async () => {
      vi.mocked(AssignmentV2.findById).mockResolvedValue(null);

      const req = createMockRequest({
        params: { id: new Types.ObjectId().toString() },
      });

      const res = createMockResponse();

      await assignmentsController.deleteAssignment(req as Request, res as Response);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ error: 'Assignment not found' });
    });
  });
});
