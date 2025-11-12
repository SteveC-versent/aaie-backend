# AAIE Backend Repository

## Overview

The AAIE (Artificial Assessment Intelligence for Educators) backend is a standalone Node.js API server built with TypeScript, providing comprehensive services for assignment management, submission handling, AI-powered evaluation, and user authentication. This repository contains the backend API service that works in conjunction with the AAIE frontend repository and LLM pipeline service.

**Repository Structure**: This is the backend repository of the AAIE system. The complete AAIE system consists of:

- **Backend Repository** (this repository) - Node.js/Express API server
- **Frontend Repository** - React/TypeScript web application
- **LLM Pipeline Repository** - Python/FastAPI AI evaluation service

## Current Status - Production Ready

**FULLY OPERATIONAL** - All core features are implemented and working with real APIs:

- Real PDF text extraction using pdf2json library
- AI-powered classification (Human/AI/Hybrid) with confidence scores using Google Gemini 1.5 Pro
- Real LLM pipeline integration with Gemini API (no mock APIs)
- Comprehensive rubric evaluation system with AI-assisted scoring
- Advanced file upload and processing with persistent MongoDB storage
- Real-time notification system with persistent storage
- Production-ready Docker containerization

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- LLM Pipeline service running on port 8000
- AAIE Frontend repository (for full system)

### Backend Setup

```bash
# Clone this backend repository
git clone <backend-repository-url>
cd aaie-backend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your configuration

# Start development server
npm run dev
```

### Full System Setup

To run the complete AAIE system, you need all three repositories:

1. **LLM Pipeline Service** (port 8000):

   ```bash
   # In LLM pipeline repository
   cd llm-eval-pipeline_updated
   pip install -r requirements.txt
   uvicorn main:app --host 0.0.0.0 --port 8000
   ```
2. **Backend API** (port 4000):

   ```bash
   # In this backend repository
   npm run dev
   ```
3. **Frontend Application** (port 5173):

   ```bash
   # In frontend repository
   cd aaie-frontend
   npm install
   npm run dev
   ```

## Table of Contents

- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Key Features](#key-features)
- [Core Services](#core-services)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)
- [AI Integration](#ai-integration)
- [File Handling](#file-handling)
- [Authentication](#authentication)
- [Development](#development)
- [Testing](#testing)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Performance](#performance)
- [Contributing](#contributing)

## Quick Navigation

- **[Requirements Document](./REQUIREMENTS.md)** - Comprehensive requirements specification
- **[Requirements.txt](./requirements.txt)** - Complete dependency list and system requirements
- **[API Documentation](./API_DOCUMENTATION.md)** - Complete API reference and endpoints
- **[Database Setup](./DATABASE_SETUP.md)** - MongoDB configuration and schema setup
- **[AI Service Integration](./AI_SERVICE_INTEGRATION.md)** - AI evaluation and LLM integration
- **[Server Configuration](./src/server.ts)** - Main server setup and middleware
- **[Services](./src/services/)** - Business logic and service layer
- **[Routes](./src/routes/)** - API route handlers and controllers
- **[Models](./src/models/)** - Database models and schemas

## Development Status

| Feature                  | Status   | Description                                |
| ------------------------ | -------- | ------------------------------------------ |
| Authentication           | Complete | JWT-based auth with role management        |
| Assignment Management    | Complete | Full CRUD operations with filtering        |
| PDF Submission           | Complete | Real PDF text extraction and analysis      |
| AI Evaluation            | Complete | Real LLM integration with Gemini API       |
| File Upload              | Complete | PDF processing with pdf2json library       |
| Database Integration     | Complete | MongoDB with Mongoose ODM                  |
| LLM Pipeline Integration | Complete | Real-time AI classification and evaluation |
| API Documentation        | Complete | Comprehensive endpoint documentation       |
| Error Handling           | Complete | Centralized error management               |
| Validation               | Complete | Zod schema validation                      |
| Security                 | Complete | CORS, authentication, input validation     |

## Architecture

### Technology Stack

- **Runtime**: Node.js with TypeScript 5.9.2
- **Framework**: Express.js 4.19.2
- **Database**: MongoDB with Mongoose ODM 8.6.3
- **Authentication**: JWT tokens with bcryptjs
- **File Upload**: Multer 2.0.2
- **PDF Processing**: pdf2json for real text extraction
- **AI Integration**: LLM pipeline service with Gemini API
- **Validation**: Zod 3.25.6
- **Development**: tsx for hot reloading
- **Build Tool**: TypeScript compiler

### Project Structure

```
backend/
├── src/
│   ├── server.ts              # Main server configuration
│   ├── ai-service.ts          # AI evaluation service with LLM integration
│   ├── middleware/            # Custom middleware
│   │   └── auth.ts           # Authentication middleware
│   ├── routes/               # API route handlers
│   │   ├── auth.ts          # Authentication routes
│   │   ├── assignments.ts   # Assignment management
│   │   ├── profile.ts       # User profile management
│   │   ├── pdf-submission.ts # PDF submission handling
│   │   └── rubric-evaluation.ts # AI evaluation routes
│   ├── services/            # Business logic services
│   │   ├── assignment-service.ts
│   │   ├── json-loader.ts
│   │   ├── pdf-processing-service.ts # Real PDF text extraction
│   │   ├── rubric-evaluation-service.ts
│   │   └── llm-pipeline-service.ts # LLM integration service
│   ├── models/              # Database models
│   │   └── Assignment.ts
│   └── types/               # TypeScript type definitions
│       ├── assignment.ts
│       └── express.d.ts
├── dist/                    # Compiled JavaScript output
├── uploads/                 # File upload storage
│   ├── submissions/         # PDF submissions
│   └── profile_images/      # User profile images
├── scripts/                 # Utility scripts
└── package.json            # Dependencies and scripts
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn
- LLM Pipeline service (Python FastAPI) - separate repository
- AAIE Frontend repository - separate repository

### Repository Dependencies

This backend repository is designed to work with:

- **LLM Pipeline Repository**: Provides AI evaluation services via FastAPI
- **Frontend Repository**: Consumes this backend API for the user interface
- **MongoDB**: Database for data persistence

### Environment Setup

Create a `.env` file in this backend repository directory:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/aaie
# or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/aaie

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Server
PORT=4000
NODE_ENV=development

# LLM Pipeline Integration (separate repository)
LLM_PIPELINE_URL=http://localhost:8000
LLM_PIPELINE_TIMEOUT=30000

# CORS Configuration (for frontend repository)
CORS_ORIGIN=http://localhost:5173
```

### Requirements and Dependencies

For detailed information about system requirements and dependencies:

- **[REQUIREMENTS.md](./REQUIREMENTS.md)** - Comprehensive requirements specification including functional requirements, non-functional requirements, technical requirements, API endpoints, and testing requirements
- **[requirements.txt](./requirements.txt)** - Complete list of all dependencies with version numbers, system requirements, environment variables, external service dependencies, and key features

### Installation

```bash
# Install dependencies for this backend repository
npm install

# Start development server with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### Development Workflow

1. **Start LLM Pipeline** (separate repository):

   ```bash
   cd ../llm-eval-pipeline_updated
   uvicorn main:app --host 0.0.0.0 --port 8000
   ```
2. **Start Backend API** (this repository):

   ```bash
   npm run dev
   ```
3. **Start Frontend** (separate repository):

   ```bash
   cd ../aaie-frontend
   npm run dev
   ```

## Key Features

- **Secure Authentication** - JWT-based authentication with role-based access control
- **Assignment Management** - Complete CRUD operations for assignments with filtering
- **Real PDF Processing** - **ACTIVE** - PDF text extraction using pdf2json library
- **AI-Powered Evaluation** - **ACTIVE** - Real LLM integration with Gemini API
- **File Upload System** - Secure PDF upload with real text extraction
- **Database Integration** - MongoDB with Mongoose ODM for data persistence
- **API Documentation** - Comprehensive REST API with detailed documentation
- **Error Handling** - Centralized error management with proper HTTP status codes
- **Input Validation** - Zod schema validation for all API endpoints
- **Security Features** - CORS, authentication, input sanitization, and rate limiting

## Core Services

### 1. Authentication Service

- **User Registration**: Secure user registration with password hashing
- **User Login**: JWT token generation and validation
- **Role Management**: Educator and admin role-based access control
- **Session Management**: Token refresh and logout functionality

### 2. Assignment Service

- **CRUD Operations**: Create, read, update, delete assignments
- **Status Management**: Active/closed assignment status workflow
- **Filtering**: Advanced filtering by status, date, and other criteria
- **Validation**: Comprehensive assignment data validation

### 3. PDF Submission Service (**REAL ANALYSIS)**

- **PDF Upload**: Secure file upload with validation
- **Real Text Extraction**: **ACTIVE** - Extract actual text content using pdf2json
- **Content Analysis**: Real content analysis by LLM pipeline
- **Status Workflow**: Draft → Submitted → Reviewed → Archived
- **File Management**: Secure file storage and retrieval

### 4. AI Evaluation Service _ **ACTIVE**

- **Real LLM Integration**: **ACTIVE** - Gemini API integration via LLM pipeline
- **Content Classification**: Human/AI/Hybrid detection with confidence scores
- **Rubric Scoring**: Standardized rubric evaluation (content_quality, authenticity, writing_style)
- **Automated Feedback**: AI-generated feedback and suggestions
- **Performance Analysis**: Detailed evaluation breakdown

### 5. LLM Pipeline Service _ **ACTIVE**

- **Real-time Communication**: Direct integration with FastAPI LLM service
- **Health Monitoring**: Automatic health checks and fallback mechanisms
- **Response Processing**: Convert LLM responses to AAIE format
- **Error Handling**: Robust error handling with graceful degradation

## API Endpoints

### Authentication Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Assignment Endpoints

- `GET /api/assignments` - List assignments with filtering
- `POST /api/assignments` - Create new assignment
- `GET /api/assignments/:id` - Get assignment by ID
- `PUT /api/assignments/:id` - Update assignment
- `DELETE /api/assignments/:id` - Delete assignment

### PDF Submission Endpoints (**REAL ANALYSIS)**

- `POST /api/pdf-submission/submit` - Upload PDF and analyze real content
- `GET /api/pdf-submission/:id` - Get PDF submission details

### Evaluation Endpoints _ **ACTIVE**

- `GET /api/evaluations/:submissionId` - Get evaluation results
- `PUT /api/evaluations/:submissionId` - Update evaluation
- `POST /llm/rubric-score` - Get AI rubric scoring

### Utility Endpoints

- `GET /api/health` - Health check endpoint
- `GET /api/json-assignments` - List JSON-based assignments
- `GET /api/json-assignments/statistics` - Get assignment statistics

## Database Schema

### User Model

```typescript
interface User {
  _id: ObjectId;
  email: string;
  password: string; // hashed
  name: string;
  role: 'educator' | 'admin';
  institution?: string;
  created_at: Date;
  updated_at: Date;
}
```

### Assignment Model

```typescript
interface Assignment {
  _id: ObjectId;
  title: string;
  unit_code: string;
  description?: string;
  due_at: Date;
  status: 'active' | 'closed';
  owner_id: ObjectId; // Reference to User
  prompt_text?: string;
  created_at: Date;
  updated_at: Date;
}
```

### Submission Model

```typescript
interface Submission {
  _id: ObjectId;
  assignment_id: ObjectId; // Reference to Assignment
  student_id: string;
  student_name?: string;
  content?: string; // Real extracted PDF content
  file_url?: string;
  status: 'draft' | 'submitted' | 'reviewed' | 'needs_followup' | 'archived';
  chat_log?: string;
  submitted_at?: Date;
  created_at: Date;
  updated_at: Date;
}
```

### Evaluation Model

```typescript
interface Evaluation {
  _id: ObjectId;
  submission_id: ObjectId; // Reference to Submission
  classification: 'Human' | 'AI' | 'Hybrid';
  confidence: number; // 0.5 or 0.95 (Gemini API behavior)
  rubric_scores: {
    content_quality: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
    authenticity: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
    writing_style: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
  };
  llm_feedback: string;
  teacher_notes?: string;
  evaluated_by?: ObjectId; // Reference to User
  evaluation_history: Array<{
    timestamp: Date;
    changes: any;
    changed_by: ObjectId;
  }>;
  created_at: Date;
  updated_at: Date;
}
```

## AI Integration _ **ACTIVE**

### LLM Pipeline Integration

- **Real API Integration**: **ACTIVE** - Direct integration with Gemini API via FastAPI service
- **Health Monitoring**: Automatic health checks and fallback mechanisms
- **Response Processing**: Convert LLM responses to AAIE format
- **Error Handling**: Robust error handling with graceful degradation

### AI Evaluation Process _ **ACTIVE**

1. **Content Analysis**: Analyze real PDF content extracted by pdf2json
2. **LLM Classification**: Real-time Human/AI/Hybrid detection via Gemini API
3. **Confidence Scoring**: 50% or 95% confidence levels (Gemini API behavior)
4. **Rubric Application**: Standardized rubric evaluation (content_quality, authenticity, writing_style)
5. **Feedback Generation**: AI-generated comprehensive feedback
6. **Result Storage**: Store evaluation results in database

### LLM Pipeline Communication

```typescript
// Health check
const isHealthy = await llmPipelineService.healthCheck();

// Comprehensive evaluation
const evaluation = await llmPipelineService.evaluateSubmission({
  domain: 'accounting',
  prompt: 'Evaluate this student submission',
  rubric: standardizedRubric,
  submission: extractedPDFContent
});
```

## File Handling

### PDF Upload System

- **File Validation**: PDF type and size validation (10MB limit)
- **Real Text Extraction**: **ACTIVE** - Extract actual text using pdf2json library
- **Secure Storage**: Organized file storage in `/uploads/submissions/`
- **Unique Naming**: Prevent filename conflicts with timestamp-based naming
- **Content Analysis**: Real content analysis by LLM pipeline

### PDF Processing Service _ **ACTIVE**

```typescript
// Real PDF text extraction
const pdfData = await pdfParse(dataBuffer);
const extractedText = pdfData.text;

// Clean and process text
const cleanText = extractedText
  .replace(/\s+/g, ' ')
  .replace(/\n\s*\n/g, '\n')
  .trim();
```

### File Storage Structure

```
uploads/
├── submissions/
│   ├── submission-{timestamp}-{random}.pdf
│   └── ...
└── profile_images/
    ├── profile_image-{timestamp}-{random}.png
    └── ...
```

## Authentication

### JWT Implementation

- **Token Generation**: Secure JWT token creation
- **Token Validation**: Middleware for token verification
- **Role-based Access**: Different permissions for educators and admins
- **Password Security**: bcryptjs for password hashing
- **Session Management**: Token refresh and logout

### Authentication Middleware

```typescript
// Protected routes
app.use('/api/assignments', authMiddleware);
app.use('/api/submissions', authMiddleware);
app.use('/api/profile', authMiddleware);

// Public routes
app.use('/api/auth', authRoutes);
app.use('/api/health', healthCheck);
```

## Development

### Code Organization

- **Modular Structure**: Separated concerns with services, routes, and models
- **TypeScript**: Full type safety with interfaces and types
- **Error Handling**: Centralized error handling with proper HTTP status codes
- **Validation**: Zod schemas for request validation
- **Middleware**: Custom middleware for authentication and logging

### Development Scripts

```bash
# Development with hot reload
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint

# Build for production
npm run build

# Start production server
npm start
```

### Environment Configuration

- **Development**: Hot reloading with tsx
- **Production**: Compiled JavaScript with Node.js
- **Environment Variables**: Secure configuration management
- **Database Connection**: MongoDB connection with error handling

## Testing

### Testing Strategy

- **Unit Tests**: Individual service and function testing
- **Integration Tests**: API endpoint testing
- **Database Tests**: MongoDB integration testing
- **Authentication Tests**: JWT and role-based access testing
- **PDF Processing Tests**: Real PDF text extraction testing
- **LLM Integration Tests**: AI evaluation testing

### Test Setup

```bash
# Install testing dependencies
npm install --save-dev jest @types/jest supertest

# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## Deployment

### Backend Repository Deployment

```bash
# Build the backend application
npm run build

# Start production server
npm start
```

### Environment Variables for Production

```env
NODE_ENV=production
PORT=4000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your-production-secret
LLM_PIPELINE_URL=http://your-llm-pipeline:8000
CORS_ORIGIN=https://your-frontend-domain.com
```

### Multi-Repository Deployment

For production deployment, you need to deploy all three repositories:

1. **LLM Pipeline Repository**: Deploy Python/FastAPI service
2. **Backend Repository** (this repository): Deploy Node.js/Express API
3. **Frontend Repository**: Deploy React application

Each repository can be deployed independently with proper environment configuration.

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist/ ./dist/
EXPOSE 4000
CMD ["npm", "start"]
```

## Documentation

### API Documentation

- **Complete Endpoint Reference**: All API endpoints documented
- **Request/Response Examples**: Detailed examples for each endpoint
- **Authentication Requirements**: Clear authentication documentation
- **Error Codes**: Comprehensive error code reference
- **PDF Processing**: Real PDF text extraction documentation

### Code Documentation

- **TypeScript Interfaces**: Well-documented type definitions
- **Service Documentation**: Business logic documentation
- **Database Schema**: Complete schema documentation
- **Setup Guides**: Step-by-step setup instructions
- **LLM Integration**: AI evaluation documentation

## Security

### Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcryptjs for secure password storage
- **Input Validation**: Zod schema validation for all inputs
- **CORS Configuration**: Proper CORS setup for cross-origin requests
- **File Upload Security**: Secure file upload with validation
- **Error Handling**: Secure error messages without information leakage

### Security Best Practices

- **Environment Variables**: Sensitive data in environment variables
- **Input Sanitization**: All user inputs sanitized and validated
- **Rate Limiting**: API rate limiting to prevent abuse
- **HTTPS**: SSL/TLS encryption for production
- **Database Security**: MongoDB security best practices

## Troubleshooting

### Common Issues

#### Database Connection Issues

```bash
# Check MongoDB connection
mongosh "mongodb://localhost:27017/aaie"

# Check environment variables
echo $MONGODB_URI
```

#### Authentication Issues

```bash
# Check JWT secret
echo $JWT_SECRET

# Verify token format
# Token should be: Bearer <jwt-token>
```

#### PDF Processing Issues

```bash
# Check uploads directory permissions
ls -la uploads/

# Check file size limits
# Default: 10MB for PDFs

# Test PDF extraction
node -e "const pdfParse = require('pdf-parse'); console.log('PDF parsing available')"
```

#### LLM Pipeline Issues

```bash
# Check LLM pipeline health
curl http://localhost:8000/docs

# Check environment variables
echo $LLM_PIPELINE_URL
```

### Debug Information

```typescript
// Enable debug logging
process.env.DEBUG = 'aaie:*';

// Check server logs
tail -f backend.log
```

## Performance

### Performance Optimization

- **Database Indexing**: Proper MongoDB indexes for queries
- **Connection Pooling**: MongoDB connection pooling
- **Caching**: Response caching for frequently accessed data
- **File Streaming**: Efficient file upload and download
- **Error Handling**: Fast error responses
- **LLM Pipeline**: Optimized communication with AI service

### Monitoring

- **Health Checks**: `/api/health` endpoint for monitoring
- **Logging**: Comprehensive logging for debugging
- **Metrics**: Performance metrics collection
- **Error Tracking**: Error monitoring and alerting
- **LLM Pipeline Health**: Real-time AI service monitoring

## Contributing

### Development Setup

1. Fork this backend repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Install dependencies: `npm install`
4. Make your changes
5. Run tests: `npm test`
6. Run linting: `npm run lint`
7. Commit your changes: `git commit -m 'Add amazing feature'`
8. Push to the branch: `git push origin feature/amazing-feature`
9. Open a Pull Request

### Multi-Repository Development

When developing features that span multiple repositories:

1. **Backend Changes** (this repository): Make API changes here
2. **Frontend Changes**: Make UI changes in the frontend repository
3. **LLM Pipeline Changes**: Make AI service changes in the LLM pipeline repository

Coordinate changes across repositories and test the full system integration.

### Code Standards

- Follow TypeScript best practices
- Use ESLint for code formatting
- Write tests for new features
- Update documentation as needed
- Follow the existing service patterns
- Test PDF processing functionality
- Verify LLM integration

### Reporting Issues

- Use the issue template
- Provide clear reproduction steps
- Include error logs and stack traces
- Add environment information
- Include PDF processing details if relevant
- Provide LLM pipeline status if applicable

---
