# Routes Directory

## Overview

The `routes` directory contains all API route handlers and controllers for the AAIE backend application. These routes handle HTTP requests, validate input data, and coordinate with services to provide the API endpoints. The routes are designed to work with the current MongoDB-based system and will be updated during the migration to MariaDB.

## Table of Contents

- [Directory Structure](#directory-structure)
- [Authentication Routes](#authentication-routes)
- [Assignment Routes](#assignment-routes)
- [Profile Routes](#profile-routes)
- [PDF Submission Routes](#pdf-submission-routes)
- [Rubric Evaluation Routes](#rubric-evaluation-routes)
- [Route Architecture](#route-architecture)
- [Middleware Integration](#middleware-integration)
- [Error Handling](#error-handling)
- [Testing](#testing)

## Directory Structure

```
routes/
├── auth.ts                    # Authentication endpoints
├── assignments.ts             # Assignment management endpoints
├── profile.ts                 # User profile endpoints
├── pdf-submission.ts          # Real PDF submission endpoints with text extraction
└── rubric-evaluation.ts       # AI evaluation endpoints with LLM integration
```

## Authentication Routes

### Purpose

Handles user authentication including registration, login, and profile management.

### Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Usage Example

```typescript
// Register new user
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe",
  "role": "educator",
  "institution": "University"
}

// Login user
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "password123"
}
```

### Key Features

- **Password Hashing**: Secure password storage with bcryptjs
- **JWT Tokens**: Token-based authentication
- **Role Management**: Educator and admin roles
- **Input Validation**: Zod schema validation
- **Error Handling**: Comprehensive error responses

## Assignment Routes

### Purpose

Handles assignment CRUD operations and management.

### Endpoints

- `GET /api/assignments` - List assignments with filtering
- `POST /api/assignments` - Create new assignment
- `GET /api/assignments/:id` - Get assignment by ID
- `PUT /api/assignments/:id` - Update assignment
- `DELETE /api/assignments/:id` - Delete assignment

### Usage Example

```typescript
// Create assignment
POST /api/assignments
{
  "title": "Research Paper",
  "unit_code": "ENG101",
  "description": "Write a research paper on climate change",
  "due_at": "2024-12-31T23:59:59Z",
  "status": "active"
}

// Get assignments with filtering
GET /api/assignments?status=active&owner_id=user123
```

### Key Features

- **CRUD Operations**: Complete assignment management
- **Filtering**: Status, date, and owner filtering
- **Validation**: Comprehensive input validation
- **Authorization**: Owner-based access control
- **Status Management**: Active/closed status workflow

## Profile Routes

### Purpose

Handles user profile management and updates.

### Endpoints

- `GET /api/profile` - Get current user profile
- `PUT /api/profile` - Update user profile
- `POST /api/profile/avatar` - Upload profile avatar

### Usage Example

```typescript
// Update profile
PUT /api/profile
{
  "name": "John Smith",
  "institution": "New University"
}

// Upload avatar
POST /api/profile/avatar
Content-Type: multipart/form-data
FormData: { avatar: <file> }
```

### Key Features

- **Profile Management**: Update user information
- **Avatar Upload**: Profile picture management
- **File Validation**: Image file validation
- **Secure Storage**: Organized file storage
- **Authorization**: User-specific access control

## PDF Submission Routes

### Purpose

Handles real PDF file uploads and submission processing with actual text extraction using pdf2json library.

### Endpoints

- `POST /api/pdf-submission/submit` - Upload PDF submission with real text extraction
- `GET /api/pdf-submission/:id` - Get PDF submission details
- `DELETE /api/pdf-submission/:id` - Delete PDF submission

### Usage Example

```typescript
// Submit PDF with real text extraction
POST /api/pdf-submission/submit
Content-Type: multipart/form-data
FormData: {
  pdf: <file>,
  assignmentId: "assignment123",
  student_id: "S001",
  student_name: "John Doe",
  domain: "accounting"
}
```

### Response Format 

```typescript
{
  "submission": {
    "_id": "string",
    "content": "string", // Real extracted PDF content
    "filename": "string",
    "fileSize": "number"
  },
  "evaluation": {
    "classification": "Human|AI|Hybrid",
    "confidence": "number", // 0.5 or 0.95
    "criterion_scores": {
      "content_quality": "excellent|good|average|needs_improvement|poor",
      "authenticity": "excellent|good|average|needs_improvement|poor",
      "writing_style": "excellent|good|average|needs_improvement|poor"
    },
    "llm_classification": {
      "classification": "Human|AI|Hybrid",
      "confidence": "number",
      "rationale": "string"
    }
  }
}
```

### Key Features

- **Real Text Extraction**: **ACTIVE** - Extract actual text using pdf2json library
- **File Upload**: Secure PDF file upload (10MB limit)
- **AI Analysis**: Real-time AI evaluation with LLM pipeline
- **File Validation**: PDF type and size validation
- **Storage Management**: Organized file storage with unique naming
- **Processing Pipeline**: Complete submission processing with real content analysis

## Rubric Evaluation Routes _ **LLM INTEGRATION**

### Purpose

Handles AI-powered evaluation and rubric scoring with real LLM pipeline integration.

### Endpoints

- `GET /api/evaluations/:submissionId` - Get evaluation results
- `PUT /api/evaluations/:submissionId` - Update evaluation
- `POST /llm/rubric-score` - Get AI rubric scoring with real LLM

### Usage Example

```typescript
// Get evaluation with real AI results
GET /api/evaluations/submission123

// Update evaluation
PUT /api/evaluations/submission123
{
  "teacher_notes": "Additional feedback from teacher",
  "rubric_scores": {
    "content_quality": "excellent",
    "authenticity": "good",
    "writing_style": "average"
  }
}

// Get AI rubric scoring with real LLM
POST /llm/rubric-score
{
  "student_submission": "Real extracted PDF content...",
  "domain": "accounting",
  "rubric": {
    "rubric_id": "default_rubric",
    "criteria": [
      {
        "criterion_id": "content_quality",
        "name": "Content Quality",
        "description": "Overall quality of content"
      },
      {
        "criterion_id": "authenticity",
        "name": "Authenticity",
        "description": "Likelihood of human authorship"
      },
      {
        "criterion_id": "writing_style",
        "name": "Writing Style",
        "description": "Consistency and naturalness of writing"
      }
    ]
  }
}
```

### Key Features

- **Real AI Evaluation**: **ACTIVE** - Automated rubric scoring with Gemini API
- **Standardized Rubric Dimensions**: **ACTIVE** - Consistent rubric criteria:
  - **Content Quality**: Overall quality of content
  - **Authenticity**: Likelihood of human authorship
  - **Writing Style**: Consistency and naturalness of writing
- **AI Classification**: **ACTIVE** - Human/AI/Hybrid detection with confidence scores
- **Label-based Scoring**: Excellent, Good, Average, Needs Improvement, Poor
- **Feedback Generation**: AI-generated feedback with real LLM
- **Teacher Notes**: Additional educator feedback
- **Evaluation History**: Track evaluation changes

## Route Architecture

### Design Patterns

- **RESTful Design**: Standard REST API patterns
- **Controller Pattern**: Route handlers as controllers
- **Middleware Integration**: Authentication and validation middleware
- **Service Layer**: Business logic in services
- **Error Handling**: Consistent error responses
- **LLM Integration**: **NEW** - Real-time AI evaluation integration

### Route Structure

```typescript
// Standard route structure with LLM integration
router.post('/pdf-submission/submit', authMiddleware, upload.single('pdf'), async (req, res) => {
  try {
    // Real PDF processing
    const pdfResult = await pdfProcessingService.processPDF(req.file);
  
    // Real AI evaluation
    const evaluation = await llmPipelineService.evaluateSubmission({
      domain: req.body.domain,
      submission: pdfResult.text,
      rubric: standardizedRubric
    });
  
    // Create submission with real results
    const submission = await submissionService.createSubmission({
      ...req.body,
      content: pdfResult.text,
      evaluation: evaluation
    });
  
    res.json({ submission, evaluation });
  } catch (error) {
    handleError(error, res);
  }
});
```

### Request/Response Flow

```
Client Request -> Middleware -> Route Handler -> Service -> LLM Pipeline -> Database -> Response
```

## Middleware Integration

### Authentication Middleware

```typescript
// JWT token validation
const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
```

### File Upload Middleware

```typescript
// PDF file upload with validation
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(process.cwd(), 'uploads', 'submissions'));
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});
```

### Validation Middleware

```typescript
// Zod schema validation
const validateRequest = (schema: z.ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.errors 
      });
    }
  };
};
```

### Error Handling Middleware

```typescript
// Global error handler with LLM integration
const errorHandler = (error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Route error:', error);
  
  if (error instanceof ValidationError) {
    return res.status(400).json({ error: error.message });
  }
  
  if (error instanceof NotFoundError) {
    return res.status(404).json({ error: error.message });
  }
  
  if (error instanceof LLMPipelineError) {
    // Fallback to mock evaluation
    console.warn('LLM Pipeline unavailable, using fallback');
    return res.status(503).json({ 
      error: 'AI evaluation temporarily unavailable',
      fallback: true
    });
  }
  
  return res.status(500).json({ error: 'Internal server error' });
};
```

## Error Handling

### Error Types

- **ValidationError**: Input validation failures (400)
- **AuthenticationError**: Authentication failures (401)
- **AuthorizationError**: Authorization failures (403)
- **NotFoundError**: Resource not found (404)
- **ConflictError**: Resource conflicts (409)
- **LLMPipelineError**: **NEW** - LLM pipeline service errors (503)
- **PDFProcessingError**: **NEW** - PDF text extraction errors (422)
- **InternalServerError**: Server errors (500)

### Error Response Format

```typescript
interface ErrorResponse {
  error: string;
  details?: any;
  timestamp: string;
  path: string;
  fallback?: boolean; // NEW - Indicates if fallback was used
}
```

### Error Handling Pattern

```typescript
// Consistent error handling with LLM integration
try {
  const result = await service.operation(data);
  res.json(result);
} catch (error) {
  if (error instanceof ValidationError) {
    return res.status(400).json({ error: error.message });
  }
  
  if (error instanceof NotFoundError) {
    return res.status(404).json({ error: error.message });
  }
  
  if (error instanceof LLMPipelineError) {
    // Log error and use fallback
    console.error('LLM Pipeline error:', error);
    return res.status(503).json({ 
      error: 'AI evaluation temporarily unavailable',
      fallback: true
    });
  }
  
  return res.status(500).json({ error: 'Internal server error' });
}
```

## Testing

### Unit Testing

```typescript
import request from 'supertest';
import { app } from '../server';

describe('PDF Submission Routes', () => {
  let authToken: string;

  beforeEach(async () => {
    // Setup test user and get auth token
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password' });
  
    authToken = response.body.token;
  });

  it('should process PDF submission with real text extraction', async () => {
    const filePath = path.join(__dirname, 'fixtures', 'test.pdf');
  
    const response = await request(app)
      .post('/api/pdf-submission/submit')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('pdf', filePath)
      .field('assignmentId', 'assignment123')
      .field('student_id', 'S001')
      .field('student_name', 'Test Student')
      .field('domain', 'accounting')
      .expect(201);

    expect(response.body.submission.content).toBeDefined();
    expect(response.body.evaluation.classification).toMatch(/^(Human|AI|Hybrid)$/);
    expect(response.body.evaluation.criterion_scores).toHaveProperty('content_quality');
    expect(response.body.evaluation.criterion_scores).toHaveProperty('authenticity');
    expect(response.body.evaluation.criterion_scores).toHaveProperty('writing_style');
  });
});
```

### Integration Testing

```typescript
describe('LLM Integration', () => {
  it('should evaluate submission with real LLM', async () => {
    const submissionData = {
      student_submission: 'Real PDF content...',
      domain: 'accounting',
      rubric: standardizedRubric
    };
  
    const response = await request(app)
      .post('/llm/rubric-score')
      .set('Authorization', `Bearer ${authToken}`)
      .send(submissionData)
      .expect(200);

    expect(response.body.classification).toMatch(/^(Human|AI|Hybrid)$/);
    expect(response.body.confidence).toBeGreaterThanOrEqual(0.5);
    expect(response.body.rubric_scores).toHaveProperty('content_quality');
    expect(response.body.rubric_scores).toHaveProperty('authenticity');
    expect(response.body.rubric_scores).toHaveProperty('writing_style');
  });
});
```

### Mocking Services

```typescript
// Mock LLM pipeline service for testing
jest.mock('../services/llm-pipeline-service', () => ({
  LLMPipelineService: jest.fn().mockImplementation(() => ({
    healthCheck: jest.fn().mockResolvedValue(true),
    evaluateSubmission: jest.fn().mockResolvedValue({
      classification: { label: 'Human', rationale: 'Test rationale' },
      confidence: { confidence: 0.95, basis: 'Test basis' },
      rubric_scores: {
        scores: [
          { criterion_id: 'content_quality', name: 'Content Quality', rating: 'good', reason: 'Test reason' },
          { criterion_id: 'authenticity', name: 'Authenticity', rating: 'excellent', reason: 'Test reason' },
          { criterion_id: 'writing_style', name: 'Writing Style', rating: 'average', reason: 'Test reason' }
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

### Route Optimization

- **Middleware Ordering**: Optimize middleware execution order
- **Request Validation**: Early validation to prevent unnecessary processing
- **Response Caching**: Cache frequently accessed data
- **Async Operations**: Non-blocking I/O operations
- **LLM Pipeline Optimization**: **NEW** - Optimize LLM API calls and responses
- **PDF Processing Optimization**: **NEW** - Optimize PDF text extraction performance

### Error Handling Optimization

- **Error Caching**: Cache common error responses
- **Logging Optimization**: Efficient error logging
- **Response Compression**: Compress error responses
- **Timeout Handling**: Implement request timeouts
- **LLM Fallback**: **NEW** - Efficient fallback mechanisms for LLM failures

## Migration Considerations

### Current State (MongoDB)

- All routes work with MongoDB and Mongoose ODM
- PDF processing uses pdf2json library for real text extraction
- LLM integration uses REST API calls to Python FastAPI service
- Error handling includes fallback mechanisms

### Future State (MariaDB)

- Routes will be updated to use ActiveRecord ORM
- Database queries will be converted to SQL
- Route interfaces will remain consistent
- LLM integration will continue to work with REST API

### Migration Strategy

- **Route Layer**: Maintain route interfaces during migration
- **Service Layer**: Update only the service layer
- **Testing**: Comprehensive testing before and after migration
- **Rollback Plan**: Ability to revert to MongoDB if needed

---

**Routes Directory** - API route handlers for the AAIE backend system with real PDF processing and LLM integration.
