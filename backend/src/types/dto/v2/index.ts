// Placeholder DTOs for v2. Replace with Zod schemas in Part 2 step 4.
// These are intentionally minimal so TypeScript imports succeed.

export * from './assignment.js';
export * from './submission.js';
export * from './misc.js';

export type V2PlaceholderResponse = {
  id: string;
  title: string;
  description?: string;
};

// Additional v2 DTOs are exported above.
