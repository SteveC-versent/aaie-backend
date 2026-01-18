import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export const validate = (schema: ZodSchema<unknown>): ((req: Request, res: Response, next: NextFunction) => void) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req.body);
      // attach parsed body for downstream handlers (typed as unknown)
      (req as Request & { validatedBody?: unknown }).validatedBody = parsed;
      void next();
      return;
    } catch (err: unknown) {
      if (err instanceof ZodError) {
        res.status(400).json({ error: 'Validation failed', details: err.errors });
        return;
      }
      res.status(400).json({ error: 'Validation failed', details: String(err) });
      return;
    }
  };
};

// validates req.query, attaches validatedQuery, returns 422 on zod error
export const validateQuery = (schema: ZodSchema<unknown>): ((req: Request, res: Response, next: NextFunction) => void) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req.query);
      // attach parsed query for downstream handlers (typed as unknown)
      (req as Request & { validatedQuery?: unknown }).validatedQuery = parsed;
      void next();
      return;
    } catch (err: unknown) {
      if (err instanceof ZodError) {
        res.status(422).json({ error: 'Validation failed', details: err.errors });
        return;
      }
      res.status(422).json({ error: 'Validation failed', details: String(err) });
      return;
    }
  };
};



export default validate;
