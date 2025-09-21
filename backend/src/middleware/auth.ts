import { Request, Response, NextFunction } from "express";

export function devAuth(req: Request, _res: Response, next: NextFunction) {
  const DEMO_USER_ID = process.env.DEMO_USER_ID || "demo-educator";
  (req as any).userId = req.header("x-user-id") || DEMO_USER_ID;
  next();
}
