import { z } from 'zod';

// Generic error response
export const ErrorResponseSchema = z.object({
  error: z.string(),
  details: z.record(z.unknown()).optional()
});

// PDF parse response (note: actual file upload is handled by multer)
export const PDFParseResponseSchema = z.object({
  extracted_text: z.string(),
  page_count: z.number().int().nonnegative()
});

export type ErrorResponseDTO = z.infer<typeof ErrorResponseSchema>;
export type PDFParseResponseDTO = z.infer<typeof PDFParseResponseSchema>;

export default {
  ErrorResponseSchema,
  PDFParseResponseSchema
};
