import { Request, Response } from 'express';
import { SubmissionV2 } from '../../models/v2/Submission.js';
import { AssignmentV2 } from '../../models/v2/Assignment.js';
import { evaluateSubmissionV2 } from '../../services/pipeline-adapter-v2.js';
import logger from '../../utils/logger.js';

interface AuthUser {
  userId: string;
  role: string;
}

interface AssignmentLean {
  id: string;
  created_at: string;
  description: string;
  title: string;
  unit_code: string;
  due_at: string;
  domain: string;
  rubric?: {
    rubric_id: string;
    criteria: {
      name: string;
      description: string;
      criterion_id: string;
      weight: number;
      performance_descriptors: {
        excellent: string;
        good: string;
        average: string;
        needs_improvement: string;
        poor: string;
      };
    }[];
  };
  owner_id?: string;
}

/**
 * POST /submissions/:submissionId/evaluate
 * Manually triggers the evaluation pipeline.
 */
export const reRunEvaluation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { submissionId } = req.params;
    const authUser = (req as Request & { user: AuthUser }).user; // Populated by authMiddleware

    // 1. Fetch the existing Submission
    const submission = await SubmissionV2.findById(submissionId);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    // 2. Fetch the latest Assignment context (Snapshots the latest Rubric)
    const assignment = await AssignmentV2.findById(submission.assignment_id).lean() as unknown as AssignmentLean | null;
    if (!assignment) {
      res.status(404).json({ error: 'Associated assignment not found' });
      return;
    }

    // 3. Authorization: Educator ownership or Admin access
    const assignmentOwnerId = String(assignment.owner_id ?? '');
    if (authUser.role !== 'admin' && assignmentOwnerId !== authUser.userId) {
      res.status(403).json({ error: 'Forbidden: Access denied to this assignment' });
      return;
    }

    // 4. Trigger the Pipeline Adapter
    // The adapter handles the LLM call and internal document persistence (.save())
    const pipelineResult = await evaluateSubmissionV2(
      assignment,
      submission,
      {
        studMode: Boolean(res.locals.studMode),
        stubs: res.locals.stubs ?? null
      }
    );

    // 5. Response Mapping per OpenAPI
    // Return only the EvaluationResponse array as per the contract
    if (pipelineResult.status === 'failed' || !pipelineResult.evaluation) {
      res.status(500).json({ 
        error: 'Evaluation failed', 
        details: { pipeline_status: pipelineResult.status } 
      });
      return;
    }

    // Return the raw EvaluationResponse array
    res.status(200).json(pipelineResult.evaluation);

  } catch (error) {
    logger.error('Manual Re-run Evaluation Error:', error);
    res.status(500).json({ error: 'Internal server error during re-evaluation' });
  }
};

/**
 * POST /submissions/:submissionId/rc-profile
 * Manually triggers the RC Profiling pipeline.
 * Useful if the chat_log was added late or the initial profiling failed.
 */
export const reRunRcProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const { submissionId } = req.params;
    const authUser = req.user; // Using the Global Augmentation we set up

    if (!authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // 1. Fetch Submission
    const submission = await SubmissionV2.findById(submissionId);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found' });
      return;
    }

    // 2. Validate Chat Log presence
    // RC Profiling cannot run without a chat history
    if (!submission.chat_log || (Array.isArray(submission.chat_log) && submission.chat_log.length === 0)) {
      res.status(400).json({ error: 'Cannot generate RC Profile: No chat log found in submission' });
      return;
    }

    // 3. Fetch Assignment for Context & Ownership
    const assignment = await AssignmentV2.findById(submission.assignment_id).lean() as unknown as AssignmentLean;
    if (!assignment) {
      res.status(404).json({ error: 'Associated assignment not found' });
      return;
    }

    // 4. Authorization
    if (authUser.role !== 'admin' && String(assignment.owner_id) !== authUser.userId) {
      res.status(403).json({ error: 'Forbidden: Access denied' });
      return;
    }

    // 5. Trigger Pipeline Adapter
    // Note: evaluateSubmissionV2 is "Best Effort". 
    // It will detect that evaluation exists and focus on completing the RC path.
    const pipelineResult = await evaluateSubmissionV2(
      assignment,
      submission,
      {
        studMode: Boolean(res.locals.studMode),
        stubs: res.locals.stubs ?? null
      }
    );

    // 6. Response Mapping per OpenAPI
    // Return only the RcProfileResponse object
    if (!pipelineResult.rc_profile) {
      res.status(500).json({ 
        error: 'RC Profiling failed', 
        details: { pipeline_status: pipelineResult.status } 
      });
      return;
    }

    res.status(200).json(pipelineResult.rc_profile);

  } catch (error) {
    logger.error('Manual Re-run RC Profile Error:', error);
    res.status(500).json({ error: 'Internal server error during RC profiling' });
  }
};