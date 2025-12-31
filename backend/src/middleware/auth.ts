import { Request, Response, NextFunction } from "express";

export function devAuth(req: Request, _res: Response, next: NextFunction): void {
  const DEMO_USER_ID = process.env.DEMO_USER_ID || "demo-educator";
  // Use a safe typed augmentation assignment instead of `any`.
  (req as unknown as { user?: { userId?: string } }).user = {
    ...(req as unknown as { user?: { userId?: string } }).user,
    userId: req.header("x-user-id") || DEMO_USER_ID,
  };
  next();
}
