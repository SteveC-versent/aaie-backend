# Services Directory

## Overview

The `services` directory contains the business logic layer of the AAIE backend application. These services handle core functionality including assignment management, submission processing, AI evaluation, and data loading operations. The services are designed to work with the current MongoDB-based system and will be updated during the migration to MariaDB.

## Table of Contents

- [Directory Structure](#directory-structure)
- [Assignment Service](#assignment-service)
- [JSON Loader Service](#json-loader-service)
- [PDF Processing Service](#pdf-processing-service)
- [Rubric Evaluation Service](#rubric-evaluation-service)
- [LLM Pipeline Service](#llm-pipeline-service)
- [Service Architecture](#service-architecture)
- [Error Handling](#error-handling)
- [Testing](#testing)

## Directory Structure

```
services/
├── assignment-service.ts        # Assignment business logic
├── json-loader.ts              # JSON data loading and parsing
├── pdf-processing-service.ts   # Real PDF file processing with text extraction
├── rubric-evaluation-service.ts # AI evaluation and rubric scoring
└── llm-pipeline-service.ts     # LLM pipeline integration service
```

## Assignment Service

### Purpose

Handles all assignment-related business logic including CRUD operations, validation, and data processing.

### Key Features

- **Assignment Creation**: Create new assignments with validation
- **Assignment Updates**: Update existing assignments with proper validation
- **Assignment Retrieval**: Fetch assignments with filtering and pagination
- **Assignment Deletion**: Safe deletion with dependency checks
- **Status Management**: Handle assignment status transitions

### Usage Example

```typescript
import { AssignmentService } from './assignment-service';

const assignmentService = new AssignmentService();

// Create assignment
const assignment = await assignmentService.createAssignment({
  title: 'Research Paper',
  unit_code: 'ENG101',
  description: 'Write a research paper on climate change',
  due_at: new Date('2024-12-31'),
  owner_id: 'user123'
});

// Get assignments with filtering
const assignments = await assignmentService.getAssignments({
  status: 'active',
  owner_id: 'user123'
});
```

### Methods

- `createAssignment(data: AssignmentData): Promise<Assignment>`
- `getAssignment(id: string): Promise<Assignment | null>`
- `getAssignments(filters?: AssignmentFilters): Promise<Assignment[]>`
- `updateAssignment(id: string, data: Partial<AssignmentData>): Promise<Assignment>`
- `deleteAssignment(id: string): Promise<void>`
- `validateAssignmentData(data: any): ValidationResult`

## JSON Loader Service

### Purpose

Handles loading and parsing of JSON-based assignment data from external files.

### Key Features

- **File Loading**: Load JSON files from the filesystem
- **Data Parsing**: Parse and validate JSON assignment data
- **Domain Management**: Handle different assignment domains (psychology, teaching, engineering, accounting, IT)
- **Error Handling**: Comprehensive error handling for file operations
- **Caching**: Cache loaded data for performance

### Usage Example

```typescript
import { JSONLoaderService } from './json-loader';

const jsonLoader = new JSONLoaderService();

// Load assignments from domain
const assignments = await jsonLoader.loadAssignmentsFromDomain('psychology');

// Get all available domains
const domains = await jsonLoader.getAvailableDomains();

// Load specific assignment
const assignment = await jsonLoader.loadAssignment('psychology', 'assignment1');
```

### Methods

- `loadAssignmentsFromDomain(domain: string): Promise<JSONAssignment[]>`
- `loadAssignment(domain: string, assignmentId: string): Promise<JSONAssignment | null>`
- `getAvailableDomains(): Promise<string[]>`
- `validateJSONData(data: any): ValidationResult`
- `clearCache(): void`

## PDF Processing Service

### Purpose

Handles real PDF file processing including upload, text extraction using pdf2json library, and file management.

### Key Features _ **ACTIVE**

- **Real Text Extraction**: **ACTIVE** - Extract actual text content using pdf2json library
- **File Upload**: Secure PDF file upload with validation (10MB limit)
- **File Storage**: Organized file storage with unique naming
- **File Validation**: Validate file type, size, and content
- **Error Handling**: Comprehensive error handling with fallback mechanisms
- **Content Processing**: Clean and process extracted text content

### Implementation Details

```typescript
import PDFParser from 'pdf2json';

// Real PDF text extraction
const pdfParser = new PDFParser();
const pdfData = await parsePDF();

// Extract text from all pages
let extractedText = '';
if (pdfData.Pages && pdfData.Pages.length > 0) {
  for (const page of pdfData.Pages) {
    if (page.Texts && page.Texts.length > 0) {
      for (const text of page.Texts) {
        if (text.R && text.R.length > 0) {
          for (const run of text.R) {
            if (run.T) {
              extractedText += decodeURIComponent(run.T) + ' ';
            }
          }
        }
      }
    }
  }
}
```

### Usage Example

```typescript
import { PDFProcessingService } from './pdf-processing-service';

const pdfService = new PDFProcessingService();

// Process uploaded PDF with real text extraction
const result = await pdfService.processPDF(file, {
  studentId: 'S001',
  assignmentId: 'assignment123'
});

// Extract real text from PDF
const text = await pdfService.extractTextFromPDF(filePath);

// Validate PDF file
const isValid = await pdfService.validatePDF(file);
```

### Methods

- `processPDF(file: Express.Multer.File, metadata: PDFMetadata): Promise<PDFProcessingResult>`
- `extractTextFromPDF(filePath: string): Promise<string>` --> **REAL EXTRACTION**
- `validatePDF(file: Express.Multer.File): Promise<boolean>`
- `storePDF(file: Express.Multer.File, metadata: PDFMetadata): Promise<string>`
- `cleanupTempFiles(): Promise<void>`

## Rubric Evaluation Service

### Purpose

Handles AI-powered evaluation of submissions using standardized rubric dimensions and AI classification.

### Key Features 

- **Standardized Rubric Evaluation**: **ACTIVE** - Evaluate submissions against consistent rubric dimensions:
  - **Content Quality**: Overall quality of content
  - **Authenticity**: Likelihood of human authorship
  - **Writing Style**: Consistency and naturalness of writing
- **AI Classification**: **ACTIVE** - Classify content as Human/AI/Hybrid with confidence scores
- **Label-based Scoring**: Generate standardized scores (Excellent, Good, Average, Needs Improvement, Poor)
- **Feedback Generation**: Generate comprehensive feedback and suggestions
- **Performance Analysis**: Analyze submission performance across criteria

### Usage Example

```typescript
import { RubricEvaluationService } from './rubric-evaluation-service';

const evaluationService = new RubricEvaluationService();

// Evaluate submission with real AI analysis
const result = await evaluationService.evaluateSubmission({
  submissionId: 'sub123',
  content: 'Real extracted PDF content...',
  assignmentId: 'assignment123',
  domain: 'accounting'
});

// Get evaluation by submission ID
const evaluation = await evaluationService.getEvaluation('sub123');

// Update evaluation
await evaluationService.updateEvaluation('sub123', {
  teacher_notes: 'Additional feedback from teacher'
});
```

### Methods

- `evaluateSubmission(data: EvaluationRequest): Promise<RubricEvaluationResult>`
- `getEvaluation(submissionId: string): Promise<Evaluation | null>`
- `updateEvaluation(submissionId: string, data: Partial<EvaluationData>): Promise<Evaluation>`
- `evaluateRubricCriteria(content: string, rubric: Rubric): Promise<CriterionScores>`
- `generateFeedback(scores: CriterionScores, classification: AIClassification): Promise<string>`

## LLM Pipeline Service _ **NEW**

### Purpose

Handles communication with the LLM evaluation pipeline service for real-time AI analysis and evaluation.

### Key Features _ **ACTIVE**

- **Health Monitoring**: **ACTIVE** - Automatic health checks with timeout management
- **Request Processing**: Convert AAIE requests to LLM pipeline format
- **Response Conversion**: Convert LLM responses to AAIE format
- **Error Handling**: Robust error handling with graceful degradation
- **Fallback Mechanisms**: Use mock evaluation if LLM pipeline unavailable

### Implementation Details

```typescript
// Health check with timeout management
async healthCheck(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
  
    const response = await fetch(`${this.config.baseUrl}/docs`, {
      method: 'GET',
      signal: controller.signal,
    });
  
    clearTimeout(timeoutId);
    return response.ok;
  } catch (error) {
    console.error('LLM Pipeline health check failed:', error);
    return false;
  }
}
```

### Usage Example

```typescript
import { LLMPipelineService } from './llm-pipeline-service';

const llmService = new LLMPipelineService();

// Check LLM pipeline health
const isHealthy = await llmService.healthCheck();

// Evaluate submission with real LLM
const evaluation = await llmService.evaluateSubmission({
  domain: 'accounting',
  prompt: 'Evaluate this student submission',
  rubric: standardizedRubric,
  submission: extractedPDFContent
});
```

### Methods

- `healthCheck(): Promise<boolean>`
- `evaluateSubmission(request: LLMEvalRequest): Promise<LLMEvaluationResponse>`
- `classifySubmission(request: LLMEvalRequest): Promise<ClassificationResponse>`
- `getConfidenceScore(request: LLMEvalRequest): Promise<ConfidenceResponse>`
- `getRubricScores(request: LLMEvalRequest): Promise<RubricScoresResponse>`
- `getFeedback(request: LLMEvalRequest): Promise<FeedbackResponse>`

## Service Architecture

### Design Patterns

- **Service Layer Pattern**: Business logic separated from controllers
- **Dependency Injection**: Services can be easily mocked and tested
- **Error Handling**: Consistent error handling across all services
- **Validation**: Input validation at the service layer
- **Caching**: Performance optimization through intelligent caching
- **Health Monitoring**: Real-time service health monitoring

### Service Dependencies

```typescript
// Service dependency graph
AssignmentService -> Database Models
JSONLoaderService -> File System
PDFProcessingService -> File System, pdf2json Library **REAL PROCESSING**
RubricEvaluationService -> LLM Pipeline Service, Database Models
LLMPipelineService -> External LLM Pipeline API **REAL INTEGRATION**
```

### Error Handling Strategy

```typescript
// Consistent error handling pattern with LLM integration
try {
  const result = await serviceMethod(data);
  return result;
} catch (error) {
  if (error instanceof ValidationError) {
    throw new BadRequestError(error.message);
  } else if (error instanceof NotFoundError) {
    throw new NotFoundError(error.message);
  } else if (error instanceof LLMPipelineError) {
    // Fallback to mock evaluation
    console.warn('LLM Pipeline unavailable, using fallback');
    return await fallbackEvaluation(data);
  } else {
    throw new InternalServerError('An unexpected error occurred');
  }
}
```

## Error Handling

### Error Types

- **ValidationError**: Input validation failures
- **NotFoundError**: Resource not found
- **ConflictError**: Resource conflicts (e.g., duplicate data)
- **InternalServerError**: Unexpected server errors
- **ExternalServiceError**: Errors from external services
- **LLMPipelineError**: **NEW** - Errors from LLM pipeline service
- **PDFProcessingError**: **NEW** - Errors during PDF text extraction

### Error Response Format

```typescript
interface ServiceError {
  code: string;
  message: string;
  details?: any;
  timestamp: string;
  fallbackUsed?: boolean; // NEW - Indicates if fallback was used
}
```

### Error Logging

```typescript
// Structured error logging with service context
logger.error('Service operation failed', {
  service: 'PDFProcessingService',
  method: 'extractTextFromPDF',
  error: error.message,
  stack: error.stack,
  context: { filename, fileSize, extractionMethod: 'pdf2json' }
});
```

## Testing

### Unit Testing

```typescript
import { PDFProcessingService } from './pdf-processing-service';

describe('PDFProcessingService', () => {
  let service: PDFProcessingService;
  let mockPDFParser: jest.Mocked<PDFParser>;

  beforeEach(() => {
    mockPDFParser = createMockPDFParser();
    service = new PDFProcessingService();
  });

  it('should extract real text from PDF', async () => {
    const mockPDFData = {
      Pages: [{
        Texts: [{
          R: [{ T: 'Sample%20text%20content' }]
        }]
      }]
    };
  
    mockPDFParser.parse.mockResolvedValue(mockPDFData);
  
    const result = await service.extractTextFromPDF('test.pdf');
  
    expect(result).toBe('Sample text content');
    expect(mockPDFParser.parse).toHaveBeenCalledWith('test.pdf');
  });
});
```

### Integration Testing

```typescript
describe('LLM Pipeline Integration', () => {
  it('should evaluate submission with real LLM', async () => {
    const submissionData = {
      domain: 'accounting',
      content: 'Real PDF content...',
      rubric: standardizedRubric
    };
  
    const result = await llmService.evaluateSubmission(submissionData);
  
    expect(result.classification).toMatch(/^(Human|AI|Hybrid)$/);
    expect(result.confidence).toBeGreaterThanOrEqual(0.5);
    expect(result.rubric_scores).toHaveProperty('content_quality');
    expect(result.rubric_scores).toHaveProperty('authenticity');
    expect(result.rubric_scores).toHaveProperty('writing_style');
  });
});
```

### Mocking External Services

```typescript
// Mock LLM pipeline service for testing
jest.mock('./llm-pipeline-service', () => ({
  LLMPipelineService: jest.fn().mockImplementation(() => ({
    healthCheck: jest.fn().mockResolvedValue(true),
    evaluateSubmission: jest.fn().mockResolvedValue({
      classification: { label: 'Human', rationale: 'Test rationale' },
      confidence: { confidence: 0.95, basis: 'Test basis' },
      rubric_scores: {
        scores: [
          { criterion_id: 'content_quality', name: 'Content Quality', rating: 'good', reason: 'Test reason' }
        ],
        overall: 'good'
      },
      feedback: {
        strengths: ['Good structure'],
        weaknesses: ['Needs more detail'],
        next_steps: ['Add more examples']
      }
    })
  }))
}));
```

## Performance Optimization

### Caching Strategy

- **JSON Data Caching**: Cache loaded JSON assignments
- **Database Query Caching**: Cache frequently accessed data
- **File Processing Caching**: Cache processed file results
- **LLM Response Caching**: **NEW** - Cache LLM evaluation results

### Memory Management

- **Stream Processing**: Use streams for large file processing
- **Connection Pooling**: Efficient database connection management
- **Garbage Collection**: Proper cleanup of temporary resources
- **PDF Processing Optimization**: **NEW** - Optimize PDF text extraction memory usage

### Async Operations

- **Non-blocking Operations**: Use async/await for I/O operations
- **Parallel Processing**: Process multiple operations concurrently
- **Timeout Handling**: Implement timeouts for external service calls
- **LLM Pipeline Timeouts**: **NEW** - Configurable timeouts for LLM requests

## Migration Considerations

### Current State (MongoDB)

- All services work with MongoDB and Mongoose ODM
- PDF processing uses pdf2json library for real text extraction
- LLM integration uses REST API calls to Python FastAPI service
- Error handling includes fallback mechanisms

### Future State (MariaDB)

- Services will be updated to use ActiveRecord ORM
- Database queries will be converted to SQL
- Service interfaces will remain consistent
- LLM integration will continue to work with REST API

### Migration Strategy

- **Service Layer**: Maintain service interfaces during migration
- **Database Layer**: Update only the data access layer
- **Testing**: Comprehensive testing before and after migration
- **Rollback Plan**: Ability to revert to MongoDB if needed

---

**Services Directory** - Business logic layer for the AAIE backend system with real PDF processing and LLM integration.
