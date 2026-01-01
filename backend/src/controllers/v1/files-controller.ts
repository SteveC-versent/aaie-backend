import { Request, Response } from 'express';
import { PDFProcessingService } from '../../services/pdf-processing-service.js';
import logger from '../../utils/logger.js';

const pdfService = new PDFProcessingService();

export const uploadPdf = (req: Request, res: Response): void => {
  // This controller returns the multer middleware; routes can use it directly
  res.status(400).json({ success: false, error: 'Use middleware from service directly' });
};

export const cleanupUploadedFile = async (filename: string): Promise<void> => {
  try {
    await pdfService.cleanupFile(filename);
  } catch (error) {
    logger.error('Controller: cleanupUploadedFile error', error);
  }
};

export default { uploadPdf, cleanupUploadedFile };
