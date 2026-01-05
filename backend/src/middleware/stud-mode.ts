import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger.js';

type StudStubs = {
  getEvaluation?: (submission: unknown, assignment: unknown) => unknown;
  getRcProfile?: (submission: unknown, assignment: unknown) => unknown;
};

/**
 * STUD_MODE middleware
 * When `process.env.STUD_MODE === 'true'` it attaches deterministic stubs
 * to `res.locals.stubs` so controllers can return fake but plausible responses.
 * Uses dynamic ESM import to avoid `require()`.
 */
export default async function studMode(req: Request, res: Response, next: NextFunction): Promise<void> {
  // Only enable STUD_MODE for V2 API and when running in development environment
  const enabled = String(process.env.STUD_MODE || 'false') === 'true' &&
                  String(process.env.API_VERSION || '') === 'v2' &&
                  String(process.env.NODE_ENV || '') === 'development';
  res.locals.studMode = enabled;
  if (enabled) {
    try {
      const stubsModule = await import('../stubs/v2/sample_responses.js');
      // module may export default or named functions; coerce via unknown then typed interface
      res.locals.stubs = (stubsModule && (stubsModule.default ?? stubsModule)) as unknown as StudStubs;
    } catch (err) {
      // If loading stubs fails, disable stud mode for this request and log the error
      logger.error('Failed to load STUD_MODE stubs:', err);
      res.locals.studMode = false;
      res.locals.stubs = undefined;
    }
  }
  next();
}
