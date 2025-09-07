# AAIE Backend Application

## Overview

The AAIE (AI-Assisted Interactive Education) backend is a robust Node.js API server built with TypeScript, providing comprehensive services for assignment management, submission handling, AI-powered evaluation, and user authentication. The backend features a clean architecture with MongoDB integration, JWT authentication, and advanced AI evaluation capabilities.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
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

- **[API Documentation](./API_DOCUMENTATION.md)** - Complete API reference and endpoints
- **[Database Setup](./DATABASE_SETUP.md)** - MongoDB configuration and schema setup
- **[AI Service Integration](./AI_SERVICE_INTEGRATION.md)** - AI evaluation and LLM integration
- **[Server Configuration](./src/server.ts)** - Main server setup and middleware
- **[Services](./src/services/)** - Business logic and service layer
- **[Routes](./src/routes/)** - API route handlers and controllers
- **[Models](./src/models/)** - Database models and schemas

## Development Status

| Feature | Status | Description |
|---------|--------|-------------|
| Authentication | Complete | JWT-based auth with role management |
| Assignment Management | Complete | Full CRUD operations with filtering |
| Submission Handling | Complete | Text and PDF submission support |
| AI Evaluation | Complete | Label-based rubric scoring |
| File Upload | Complete | PDF processing and storage |
| Database Integration | Complete | MongoDB with Mongoose ODM |
| API Documentation | Complete | Comprehensive endpoint documentation |
| Error Handling | Complete | Centralized error management |
| Validation | Complete | Zod schema validation |
| Security | Complete | CORS, authentication, input validation |

## Architecture

### Technology Stack

- **Runtime**: Node.js with TypeScript 5.9.2
- **Framework**: Express.js 4.19.2
- **Database**: MongoDB with Mongoose ODM 8.6.3
- **Authentication**: JWT tokens with bcryptjs
- **File Upload**: Multer 2.0.2
- **Validation**: Zod 3.25.6
- **Development**: tsx for hot reloading
- **Build Tool**: TypeScript compiler

### Project Structure

```
backend/
├── src/
│   ├── server.ts              # Main server configuration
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
│   │   ├── pdf-processing-service.ts
│   │   └── rubric-evaluation-service.ts
│   ├── models/              # Database models
│   │   └── Assignment.ts
│   ├── types/               # TypeScript type definitions
│   │   ├── assignment.ts
│   │   └── express.d.ts
│   └── ai-service.ts        # AI service integration
├── dist/                    # Compiled JavaScript output
├── uploads/                 # File upload storage
├── scripts/                 # Utility scripts
└── package.json            # Dependencies and scripts
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

### Environment Setup

Create a `.env` file in the backend directory:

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

# AI Service (when available)
OPENAI_API_KEY=your-openai-api-key
AI_SERVICE_URL=http://localhost:5000
```

### Installation

```bash
# Install dependencies
npm install

# Start development server with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## Key Features

- **Secure Authentication** - JWT-based authentication with role-based access control
- **Assignment Management** - Complete CRUD operations for assignments with filtering
- **Submission Handling** - Text and PDF submission support with file processing
- **AI-Powered Evaluation** - Label-based rubric scoring with automated feedback
- **File Upload System** - Secure PDF upload with text extraction capabilities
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

### 3. Submission Service
- **Text Submissions**: Direct text input with validation
- **PDF Submissions**: File upload with text extraction
- **Status Workflow**: Draft → Submitted → Reviewed → Archived
- **File Management**: Secure file storage and retrieval

### 4. AI Evaluation Service
- **Rubric Scoring**: Label-based evaluation (Excellent, Good, Average, Needs Improvement, Poor)
- **AI Classification**: Human/AI/Hybrid content detection
- **Automated Feedback**: AI-generated feedback and suggestions
- **Performance Analysis**: Detailed evaluation breakdown

### 5. File Processing Service
- **PDF Upload**: Secure file upload with validation
- **Text Extraction**: PDF content extraction for evaluation
- **File Storage**: Organized file storage with unique naming
- **File Validation**: File type and size validation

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

### Submission Endpoints
- `GET /api/submissions` - List submissions with filtering
- `POST /api/submissions` - Create text submission
- `GET /api/submissions/:id` - Get submission by ID
- `PUT /api/submissions/:id` - Update submission
- `PATCH /api/submissions/:id/status` - Update submission status
- `DELETE /api/submissions/:id` - Delete submission

### PDF Submission Endpoints
- `POST /api/pdf-submission/submit` - Upload PDF submission
- `GET /api/pdf-submission/:id` - Get PDF submission details

### Evaluation Endpoints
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
  content?: string;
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
  confidence: number; // 0-1
  rubric_scores: Record<string, string>; // Label-based scores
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

## AI Integration

### AI Service Architecture
- **Mock Implementation**: Currently uses mock AI responses for development
- **LLM Integration**: Ready for OpenAI or other LLM API integration
- **Rubric Evaluation**: Label-based scoring system
- **Content Classification**: Human/AI/Hybrid detection
- **Feedback Generation**: Automated feedback and suggestions

### AI Evaluation Process
1. **Content Analysis**: Analyze submission content
2. **Rubric Application**: Apply JSON-based rubric criteria
3. **Label Scoring**: Generate label-based scores (Excellent, Good, Average, Needs Improvement, Poor)
4. **Classification**: Determine if content is Human/AI/Hybrid
5. **Feedback Generation**: Create comprehensive feedback
6. **Result Storage**: Store evaluation results in database

## File Handling

### PDF Upload System
- **File Validation**: PDF type and size validation
- **Secure Storage**: Organized file storage in `/uploads/submissions/`
- **Text Extraction**: Extract text content from PDFs
- **Unique Naming**: Prevent filename conflicts with timestamp-based naming
- **File Cleanup**: Automatic cleanup of temporary files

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

### Production Build
```bash
# Build the application
npm run build

# Start production server
npm start
```

### Environment Variables
```env
NODE_ENV=production
PORT=4000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your-production-secret
```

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

### Code Documentation
- **TypeScript Interfaces**: Well-documented type definitions
- **Service Documentation**: Business logic documentation
- **Database Schema**: Complete schema documentation
- **Setup Guides**: Step-by-step setup instructions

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

#### File Upload Issues
```bash
# Check uploads directory permissions
ls -la uploads/

# Check file size limits
# Default: 10MB for PDFs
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

### Monitoring
- **Health Checks**: `/api/health` endpoint for monitoring
- **Logging**: Comprehensive logging for debugging
- **Metrics**: Performance metrics collection
- **Error Tracking**: Error monitoring and alerting

## Contributing

### Development Setup
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Install dependencies: `npm install`
4. Make your changes
5. Run tests: `npm test`
6. Run linting: `npm run lint`
7. Commit your changes: `git commit -m 'Add amazing feature'`
8. Push to the branch: `git push origin feature/amazing-feature`
9. Open a Pull Request

### Code Standards
- Follow TypeScript best practices
- Use ESLint for code formatting
- Write tests for new features
- Update documentation as needed
- Follow the existing service patterns

### Reporting Issues
- Use the issue template
- Provide clear reproduction steps
- Include error logs and stack traces
- Add environment information

---
