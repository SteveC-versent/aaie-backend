import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger.js';

export default function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as unknown as { user?: { role?: string } }).user;
    const userRole = user?.role;
    if (!userRole || !roles.includes(userRole)) {
      logger.warn('Authorization failed - required roles:', { required: roles, actual: userRole });
      res.status(403).json({ error: 'Forbidden - insufficient privileges' });
      return;
    }
    next();
  };
}
