import express from 'express';
import { parsePdf } from '../../controllers/v2/parse-pdf-controller.js';
import { PDFProcessingService } from '../../services/pdf-processing-service.js';

const router = express.Router();
const pdfProcessingService = new PDFProcessingService();

/**
 * POST /v2/utils/parse-pdf
 * Pre-processing endpoint for PDF upload
 * Accepts multipart/form-data with 'pdf' field
 * Returns extracted text without persisting to database
 */
router.post(
  '/parse-pdf',
  pdfProcessingService.getUploadMiddleware().single('pdf'),
  parsePdf
);

export default router;
