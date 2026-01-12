import { Request, Response } from 'express';
import { PDFProcessingService } from '../../services/pdf-processing-service.js';
import logger from '../../utils/logger.js';

const pdfProcessingService = new PDFProcessingService();

/**
 * POST /v2/utils/parse-pdf
 * Pre-processing endpoint for PDF upload - extracts text without persisting to DB
 * Returns the final_submission text for frontend text area
 */
export const parsePdf = async (req: Request, res: Response): Promise<void> => {
  try {
    const file = req.file;

    // Validate file upload
    if (!file) {
      res.status(422).json({
        error: 'Validation failed',
        details: { file: 'PDF file is required' }
      });
      return;
    }

    // Validate MIME type
    if (file.mimetype !== 'application/pdf') {
      await pdfProcessingService.cleanupFile(file.filename);
      res.status(422).json({
        error: 'Validation failed',
        details: { file: 'Only PDF files are allowed' }
      });
      return;
    }

    // Process PDF and extract text
    const pdfResult = await pdfProcessingService.processPDF(file);

    // Clean up the uploaded file immediately after processing
    await pdfProcessingService.cleanupFile(file.filename);

    // Check if extraction was successful
    if (!pdfResult.success) {
      res.status(422).json({
        error: 'PDF parsing failed',
        details: {
          message: pdfResult.error || 'Unable to extract text from PDF',
          filename: pdfResult.filename
        }
      });
      return;
    }

    // Return extracted text for frontend
    res.status(200).json({
      success: true,
      final_submission: pdfResult.text,
      metadata: {
        filename: pdfResult.filename,
        file_size: pdfResult.fileSize,
        text_length: pdfResult.text.length
      }
    });

  } catch (error) {
    logger.error('PDF parsing error:', error);

    // Clean up file if it exists
    if (req.file) {
      await pdfProcessingService.cleanupFile(req.file.filename);
    }

    res.status(500).json({
      error: 'Internal server error',
      details: { message: 'Failed to process PDF file' }
    });
  }
};

export default { parsePdf };
