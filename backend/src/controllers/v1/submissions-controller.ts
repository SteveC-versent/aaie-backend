import { Request, Response } from 'express';
import mongoose from 'mongoose';
import logger from '../../utils/logger.js';

// Lightweight submission controller that currently delegates to models directly
const Submission = mongoose.models.Submission || mongoose.model('Submission', new mongoose.Schema({}, { strict: false }));

export const createSubmission = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body;
    const s = new Submission(data);
    const saved = await s.save();
    res.status(201).json({ success: true, submission: saved });
  } catch (error) {
    logger.error('Controller: createSubmission error', error);
    res.status(500).json({ success: false, error: 'Failed to create submission' });
  }
};

export default { createSubmission };
