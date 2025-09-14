# Types Directory

## Overview

The `types` directory contains TypeScript type definitions and interfaces for the AAIE backend application. These types provide compile-time type safety and serve as documentation for the data structures used throughout the application, including real PDF processing and LLM integration.

## Table of Contents

- [Directory Structure](#directory-structure)
- [Assignment Types](#assignment-types)
- [PDF Processing Types](#pdf-processing-types)
- [LLM Integration Types](#llm-integration-types)
- [Express Types](#express-types)
- [API Types](#api-types)
- [Service Types](#service-types)
- [Error Types](#error-types)
- [Type Architecture](#type-architecture)
- [Usage Examples](#usage-examples)

## Directory Structure

```
types/
├── assignment.ts              # Assignment-related type definitions
└── express.d.ts              # Express.js type extensions
```

## Assignment Types

### Purpose

Defines TypeScript interfaces and types for assignment-related data structures.

### Core Interfaces

```typescript
// Assignment data structure
export interface Assignment {
  id: string;
  title: string;
  unit_code: string;
  description?: string;
  due_at: string;
  status: 'active' | 'closed';
  owner_id: string;
  prompt_text?: string;
  created_at: string;
  updated_at: string;
}

// Assignment creation data
export interface AssignmentData {
  title: string;
  unit_code: string;
  description?: string;
  due_at: string;
  prompt_text?: string;
  status?: 'active' | 'closed';
}

// Assignment update data
export interface AssignmentUpdateData extends Partial<AssignmentData> {
  id: string;
}

// Assignment filters
export interface AssignmentFilters {
  status?: 'active' | 'closed';
  owner_id?: string;
  due_date_from?: string;
  due_date_to?: string;
  search?: string;
}

// Assignment response
export interface AssignmentResponse {
  success: boolean;
  data?: Assignment;
  error?: string;
  message?: string;
}
```

## PDF Processing Types _ **NEW**

### Purpose

Defines TypeScript interfaces and types for PDF processing and file upload operations.

### Core Interfaces

```typescript
// PDF file metadata
export interface PDFMetadata {
  studentId: string;
  assignmentId: string;
  studentName?: string;
  domain: string;
  filename: string;
  fileSize: number;
  mimeType: string;
}

// PDF processing result
export interface PDFProcessingResult {
  success: boolean;
  textContent: string;
  filename: string;
  fileSize: number;
  filePath: string;
  error?: string;
}

// PDF validation result
export interface PDFValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

// PDF extraction options
export interface PDFExtractionOptions {
  maxFileSize: number; // in bytes
  allowedMimeTypes: string[];
  extractionMethod: 'pdf2json' | 'pdf-parse' | 'pdfjs-dist';
  timeout: number; // in milliseconds
}

// PDF file upload request
export interface PDFUploadRequest {
  pdf: Express.Multer.File;
  assignmentId: string;
  student_id: string;
  student_name: string;
  domain: string;
}
```

### PDF Processing Service Types

```typescript
// PDF processing service interface
export interface PDFProcessingService {
  processPDF(file: Express.Multer.File, metadata: PDFMetadata): Promise<PDFProcessingResult>;
  extractTextFromPDF(filePath: string): Promise<string>;
  validatePDF(file: Express.Multer.File): Promise<PDFValidationResult>;
  storePDF(file: Express.Multer.File, metadata: PDFMetadata): Promise<string>;
  cleanupTempFiles(): Promise<void>;
}

// PDF processing configuration
export interface PDFProcessingConfig {
  uploadDir: string;
  maxFileSize: number;
  allowedMimeTypes: string[];
  extractionMethod: string;
  timeout: number;
}
```

## LLM Integration Types _ **NEW**

### Purpose

Defines TypeScript interfaces and types for LLM pipeline integration and AI evaluation.

### Core Interfaces

```typescript
// LLM evaluation request
export interface LLMEvalRequest {
  domain: string;
  prompt: string;
  rubric: Rubric;
  submission: string;
}

// LLM evaluation response
export interface LLMEvaluationResponse {
  classification: ClassificationResponse;
  confidence: ConfidenceResponse;
  rubric_scores: RubricScoresResponse;
  feedback: FeedbackResponse;
}

// Classification response
export interface ClassificationResponse {
  label: 'Human' | 'AI' | 'Hybrid';
  rationale: string;
}

// Confidence response
export interface ConfidenceResponse {
  confidence: number; // 0.0 to 1.0
  basis: string;
}

// Rubric scores response
export interface RubricScoresResponse {
  scores: Array<{
    criterion_id: string;
    name: string;
    rating: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
    reason: string;
  }>;
  overall: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
}

// Feedback response
export interface FeedbackResponse {
  strengths: string[];
  weaknesses: string[];
  next_steps: string[];
  summary: string;
}

// Standardized rubric structure
export interface Rubric {
  rubric_id: string;
  criteria: Array<{
    criterion_id: string;
    name: string;
    description: string;
  }>;
}

// Standardized rubric dimensions
export interface StandardizedRubricScores {
  content_quality: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
  authenticity: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
  writing_style: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
}
```

### LLM Pipeline Service Types

```typescript
// LLM pipeline service interface
export interface LLMPipelineService {
  healthCheck(): Promise<boolean>;
  evaluateSubmission(request: LLMEvalRequest): Promise<LLMEvaluationResponse>;
  classifySubmission(request: LLMEvalRequest): Promise<ClassificationResponse>;
  getConfidenceScore(request: LLMEvalRequest): Promise<ConfidenceResponse>;
  getRubricScores(request: LLMEvalRequest): Promise<RubricScoresResponse>;
  getFeedback(request: LLMEvalRequest): Promise<FeedbackResponse>;
}

// LLM pipeline configuration
export interface LLMPipelineConfig {
  baseUrl: string;
  timeout: number;
  retryAttempts: number;
  fallbackEnabled: boolean;
}

// LLM pipeline health status
export interface LLMPipelineHealth {
  isHealthy: boolean;
  lastCheck: Date;
  responseTime: number;
  error?: string;
}
```

## Express Types

### Purpose

Extends Express.js types to include custom properties and middleware.

### Custom Request Interface

```typescript
import { Request } from 'express';

// Authenticated request with user information
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: 'educator' | 'admin';
    name: string;
    institution?: string;
  };
}

// Request with file upload
export interface FileUploadRequest extends Request {
  file?: Express.Multer.File;
  files?: Express.Multer.File[];
}

// Request with validation
export interface ValidatedRequest<T = any> extends Request {
  body: T;
}

// NEW - Request with PDF processing
export interface PDFProcessingRequest extends Request {
  file?: Express.Multer.File;
  body: {
    assignmentId: string;
    student_id: string;
    student_name: string;
    domain: string;
  };
}

// NEW - Request with LLM evaluation
export interface LLMEvaluationRequest extends Request {
  body: {
    student_submission: string;
    domain: string;
    rubric: Rubric;
  };
}
```

### Custom Response Interface

```typescript
import { Response } from 'express';

// Standardized API response
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp?: string;
}

// NEW - PDF processing response
export interface PDFProcessingResponse {
  success: boolean;
  submission?: {
    _id: string;
    content: string;
    filename: string;
    fileSize: number;
  };
  evaluation?: {
    classification: string;
    confidence: number;
    criterion_scores: StandardizedRubricScores;
    llm_classification: ClassificationResponse;
  };
  error?: string;
}

// NEW - LLM evaluation response
export interface LLMEvaluationResponse {
  success: boolean;
  classification: ClassificationResponse;
  confidence: ConfidenceResponse;
  rubric_scores: RubricScoresResponse;
  feedback: FeedbackResponse;
  error?: string;
}
```

## API Types

### Purpose

Defines types for API requests, responses, and error handling.

### Request Types

```typescript
// Generic API request
export interface ApiRequest<T = any> {
  body: T;
  params: Record<string, string>;
  query: Record<string, string>;
  headers: Record<string, string>;
  user?: AuthenticatedUser;
}

// NEW - PDF submission request
export interface PDFSubmissionRequest {
  pdf: Express.Multer.File;
  assignmentId: string;
  student_id: string;
  student_name: string;
  domain: string;
}

// NEW - Rubric evaluation request
export interface RubricEvaluationRequest {
  student_submission: string;
  domain: string;
  rubric: Rubric;
}
```

### Response Types

```typescript
// Standard API response
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

// NEW - PDF submission response
export interface PDFSubmissionResponse {
  success: boolean;
  submission: {
    _id: string;
    content: string;
    filename: string;
    fileSize: number;
  };
  evaluation: {
    classification: string;
    confidence: number;
    criterion_scores: StandardizedRubricScores;
    llm_classification: ClassificationResponse;
  };
  error?: string;
}

// NEW - Rubric evaluation response
export interface RubricEvaluationResponse {
  success: boolean;
  classification: ClassificationResponse;
  confidence: ConfidenceResponse;
  rubric_scores: RubricScoresResponse;
  feedback: FeedbackResponse;
  error?: string;
}
```

## Service Types

### Purpose

Defines types for service layer operations and business logic.

### Service Interfaces

```typescript
// Generic service interface
export interface Service<T, CreateData, UpdateData> {
  create(data: CreateData): Promise<T>;
  getById(id: string): Promise<T | null>;
  getAll(filters?: any): Promise<T[]>;
  update(id: string, data: UpdateData): Promise<T>;
  delete(id: string): Promise<void>;
}

// Assignment service interface
export interface AssignmentService extends Service<Assignment, AssignmentData, Partial<AssignmentData>> {
  getByOwner(ownerId: string): Promise<Assignment[]>;
  getByStatus(status: 'active' | 'closed'): Promise<Assignment[]>;
  getOverdue(): Promise<Assignment[]>;
}

// NEW - PDF processing service interface
export interface PDFProcessingService {
  processPDF(file: Express.Multer.File, metadata: PDFMetadata): Promise<PDFProcessingResult>;
  extractTextFromPDF(filePath: string): Promise<string>;
  validatePDF(file: Express.Multer.File): Promise<PDFValidationResult>;
  storePDF(file: Express.Multer.File, metadata: PDFMetadata): Promise<string>;
  cleanupTempFiles(): Promise<void>;
}

// NEW - LLM pipeline service interface
export interface LLMPipelineService {
  healthCheck(): Promise<boolean>;
  evaluateSubmission(request: LLMEvalRequest): Promise<LLMEvaluationResponse>;
  classifySubmission(request: LLMEvalRequest): Promise<ClassificationResponse>;
  getConfidenceScore(request: LLMEvalRequest): Promise<ConfidenceResponse>;
  getRubricScores(request: LLMEvalRequest): Promise<RubricScoresResponse>;
  getFeedback(request: LLMEvalRequest): Promise<FeedbackResponse>;
}

// NEW - Evaluation service interface
export interface EvaluationService {
  evaluateSubmission(submissionId: string): Promise<EvaluationResult>;
  getEvaluation(submissionId: string): Promise<Evaluation | null>;
  updateEvaluation(submissionId: string, data: Partial<EvaluationData>): Promise<Evaluation>;
}
```

### Service Result Types

```typescript
// Service operation result
export interface ServiceResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// NEW - PDF processing result
export interface PDFProcessingResult {
  success: boolean;
  textContent: string;
  filename: string;
  fileSize: number;
  filePath: string;
  error?: string;
}

// NEW - LLM evaluation result
export interface LLMEvaluationResult {
  success: boolean;
  classification: ClassificationResponse;
  confidence: ConfidenceResponse;
  rubric_scores: RubricScoresResponse;
  feedback: FeedbackResponse;
  error?: string;
  fallbackUsed?: boolean;
}
```

## Error Types

### Purpose

Defines custom error types and error handling interfaces.

### Custom Error Classes

```typescript
// Base application error
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

// NEW - PDF processing error
export class PDFProcessingError extends AppError {
  public readonly filename: string;
  public readonly fileSize: number;

  constructor(message: string, filename: string, fileSize: number) {
    super(message, 422);
    this.filename = filename;
    this.fileSize = fileSize;
  }
}

// NEW - LLM pipeline error
export class LLMPipelineError extends AppError {
  public readonly endpoint: string;
  public readonly requestData: any;

  constructor(message: string, endpoint: string, requestData: any) {
    super(message, 503);
    this.endpoint = endpoint;
    this.requestData = requestData;
  }
}

// NEW - Text extraction error
export class TextExtractionError extends AppError {
  public readonly filePath: string;
  public readonly extractionMethod: string;

  constructor(message: string, filePath: string, extractionMethod: string) {
    super(message, 422);
    this.filePath = filePath;
    this.extractionMethod = extractionMethod;
  }
}
```

### Error Response Types

```typescript
// Error response structure
export interface ErrorResponse {
  success: false;
  error: string;
  code?: string;
  details?: any;
  timestamp: string;
  path: string;
  method: string;
  stack?: string; // Only in development
}

// NEW - PDF processing error response
export interface PDFProcessingErrorResponse extends ErrorResponse {
  filename: string;
  fileSize: number;
  extractionMethod: string;
}

// NEW - LLM pipeline error response
export interface LLMPipelineErrorResponse extends ErrorResponse {
  endpoint: string;
  fallbackUsed: boolean;
  retryAttempts: number;
}
```

## Type Architecture

### Design Principles

- **Type Safety**: Comprehensive type coverage for all data structures
- **Reusability**: Shared types across different modules
- **Extensibility**: Easy to extend and modify types
- **Documentation**: Types serve as living documentation
- **Consistency**: Consistent naming and structure conventions
- **LLM Integration**: **NEW** - Types for AI evaluation and LLM pipeline integration
- **PDF Processing**: **NEW** - Types for real PDF text extraction and processing

### Type Organization

```typescript
// Type organization pattern
export namespace AssignmentTypes {
  export interface Data { /* ... */ }
  export interface CreateData { /* ... */ }
  export interface UpdateData { /* ... */ }
  export interface Filters { /* ... */ }
  export interface Response { /* ... */ }
}

// NEW - PDF processing types
export namespace PDFProcessingTypes {
  export interface Metadata { /* ... */ }
  export interface ProcessingResult { /* ... */ }
  export interface ValidationResult { /* ... */ }
  export interface ExtractionOptions { /* ... */ }
}

// NEW - LLM integration types
export namespace LLMTypes {
  export interface EvalRequest { /* ... */ }
  export interface EvaluationResponse { /* ... */ }
  export interface ClassificationResponse { /* ... */ }
  export interface RubricScoresResponse { /* ... */ }
}

// Usage
import { AssignmentTypes, PDFProcessingTypes, LLMTypes } from './types';
const assignment: AssignmentTypes.Data = { /* ... */ };
const pdfResult: PDFProcessingTypes.ProcessingResult = { /* ... */ };
const llmResponse: LLMTypes.EvaluationResponse = { /* ... */ };
```

### Generic Types 

```typescript
// Generic response type
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

// NEW - Generic LLM response type
export interface LLMResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  fallbackUsed?: boolean;
  responseTime?: number;
}

// NEW - Generic PDF processing response type
export interface PDFResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  filename?: string;
  fileSize?: number;
  extractionMethod?: string;
}
```

## Usage Examples

### Type Usage in Services

```typescript
import { Assignment, AssignmentData, AssignmentFilters } from '../types/assignment';
import { PDFProcessingResult, PDFMetadata } from '../types/pdf-processing';
import { LLMEvaluationResponse, LLMEvalRequest } from '../types/llm-integration';

class AssignmentService {
  async createAssignment(data: AssignmentData): Promise<Assignment> {
    // Implementation with type safety
  }

  async getAssignments(filters?: AssignmentFilters): Promise<Assignment[]> {
    // Implementation with type safety
  }
}

class PDFProcessingService {
  async processPDF(file: Express.Multer.File, metadata: PDFMetadata): Promise<PDFProcessingResult> {
    // Implementation with type safety
  }

  async extractTextFromPDF(filePath: string): Promise<string> {
    // Implementation with type safety
  }
}

class LLMPipelineService {
  async evaluateSubmission(request: LLMEvalRequest): Promise<LLMEvaluationResponse> {
    // Implementation with type safety
  }

  async healthCheck(): Promise<boolean> {
    // Implementation with type safety
  }
}
```

### Type Usage in Routes

```typescript
import { AuthenticatedRequest, ApiResponse } from '../types/express';
import { Assignment, AssignmentData } from '../types/assignment';
import { PDFSubmissionRequest, PDFSubmissionResponse } from '../types/pdf-processing';
import { LLMEvaluationRequest, LLMEvaluationResponse } from '../types/llm-integration';

app.post('/api/assignments', 
  authMiddleware,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const assignmentData: AssignmentData = req.body;
      const assignment: Assignment = await assignmentService.create(assignmentData);
  
      const response: ApiResponse<Assignment> = {
        success: true,
        data: assignment,
        timestamp: new Date().toISOString()
      };
  
      res.json(response);
    } catch (error) {
      // Error handling with typed responses
    }
  }
);

// NEW - PDF submission route
app.post('/api/pdf-submission/submit',
  authMiddleware,
  upload.single('pdf'),
  async (req: PDFProcessingRequest, res: Response) => {
    try {
      const pdfResult: PDFProcessingResult = await pdfService.processPDF(req.file!, {
        studentId: req.body.student_id,
        assignmentId: req.body.assignmentId,
        studentName: req.body.student_name,
        domain: req.body.domain,
        filename: req.file!.originalname,
        fileSize: req.file!.size,
        mimeType: req.file!.mimetype
      });

      const llmRequest: LLMEvalRequest = {
        domain: req.body.domain,
        prompt: 'Evaluate this student submission',
        rubric: standardizedRubric,
        submission: pdfResult.textContent
      };

      const llmResponse: LLMEvaluationResponse = await llmService.evaluateSubmission(llmRequest);

      const response: PDFSubmissionResponse = {
        success: true,
        submission: {
          _id: 'generated-id',
          content: pdfResult.textContent,
          filename: pdfResult.filename,
          fileSize: pdfResult.fileSize
        },
        evaluation: {
          classification: llmResponse.classification.label,
          confidence: llmResponse.confidence.confidence,
          criterion_scores: {
            content_quality: llmResponse.rubric_scores.scores.find(s => s.criterion_id === 'content_quality')?.rating || 'average',
            authenticity: llmResponse.rubric_scores.scores.find(s => s.criterion_id === 'authenticity')?.rating || 'average',
            writing_style: llmResponse.rubric_scores.scores.find(s => s.criterion_id === 'writing_style')?.rating || 'average'
          },
          llm_classification: llmResponse.classification
        }
      };

      res.json(response);
    } catch (error) {
      // Error handling with typed responses
    }
  }
);
```

### Type Usage in Validation

```typescript
import { z } from 'zod';
import { AssignmentData } from '../types/assignment';
import { PDFMetadata } from '../types/pdf-processing';
import { LLMEvalRequest } from '../types/llm-integration';

const assignmentSchema = z.object({
  title: z.string().min(1).max(200),
  unit_code: z.string().min(1).max(20),
  description: z.string().max(1000).optional(),
  due_at: z.string().datetime(),
  status: z.enum(['active', 'closed']).optional()
}) satisfies z.ZodType<AssignmentData>;

// NEW - PDF metadata validation
const pdfMetadataSchema = z.object({
  studentId: z.string().min(1),
  assignmentId: z.string().min(1),
  studentName: z.string().optional(),
  domain: z.string().min(1),
  filename: z.string().min(1),
  fileSize: z.number().positive(),
  mimeType: z.string().regex(/^application\/pdf$/)
}) satisfies z.ZodType<PDFMetadata>;

// NEW - LLM evaluation request validation
const llmEvalRequestSchema = z.object({
  domain: z.string().min(1),
  prompt: z.string().min(1),
  rubric: z.object({
    rubric_id: z.string(),
    criteria: z.array(z.object({
      criterion_id: z.string(),
      name: z.string(),
      description: z.string()
    }))
  }),
  submission: z.string().min(1)
}) satisfies z.ZodType<LLMEvalRequest>;

// Type-safe validation
const validateAssignment = (data: unknown): AssignmentData => {
  return assignmentSchema.parse(data);
};

const validatePDFMetadata = (data: unknown): PDFMetadata => {
  return pdfMetadataSchema.parse(data);
};

const validateLLMRequest = (data: unknown): LLMEvalRequest => {
  return llmEvalRequestSchema.parse(data);
};
```

### Type Usage in Error Handling

```typescript
import { AppError, ValidationError, NotFoundError, PDFProcessingError, LLMPipelineError } from '../types/errors';

// Type-safe error handling
try {
  const assignment = await assignmentService.getById(id);
  if (!assignment) {
    throw new NotFoundError('Assignment', id);
  }
  return assignment;
} catch (error) {
  if (error instanceof ValidationError) {
    return res.status(400).json({ error: error.message });
  }
  if (error instanceof NotFoundError) {
    return res.status(404).json({ error: error.message });
  }
  if (error instanceof PDFProcessingError) {
    return res.status(422).json({ 
      error: error.message,
      filename: error.filename,
      fileSize: error.fileSize
    });
  }
  if (error instanceof LLMPipelineError) {
    return res.status(503).json({ 
      error: error.message,
      endpoint: error.endpoint,
      fallbackUsed: true
    });
  }
  throw error;
}
```

---

**Types Directory** - TypeScript type definitions for the AAIE backend system with real PDF processing and LLM integration support.
