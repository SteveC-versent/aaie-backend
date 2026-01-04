import { Request, Response } from 'express';

export const info = async (req: Request, res: Response): Promise<void> => {
  res.json({ success: true, version: 'v2', message: 'v2 placeholder endpoint' });
};

// TODO: Replace with controllers generated from OpenAPI v2 spec
export default { info };
