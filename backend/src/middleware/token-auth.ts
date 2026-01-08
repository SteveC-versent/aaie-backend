import { Request, Response, NextFunction } from 'express';

export const tokens = new Map<string, { userId: string; role: string; email: string }>();

export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  const userData = tokens.get(token);
  if (!userData) {
    res.status(401).json({ error: 'Invalid token' });
    return;
  }

  // Attach user to request in a type-safe manner
  (req as unknown as { user?: { userId: string; role: string; email: string } }).user = userData;
  next();
};

export default { tokens, authMiddleware };
