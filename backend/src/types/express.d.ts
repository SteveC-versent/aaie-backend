declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: string;
        email: string;
      };
    }
    interface Response {
      locals: {
        [key: string]: unknown;
        studMode?: boolean;
        stubs?: {
          getEvaluation?: (submission: unknown, assignment: unknown) => unknown;
          getRcProfile?: (submission: unknown, assignment: unknown) => unknown;
        } | undefined;
      };
    }
  }
}

export {};

