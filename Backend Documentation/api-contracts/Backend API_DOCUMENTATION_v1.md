# AAIE Backend API Documentation

## Overview
This document provides comprehensive documentation for all AAIE backend APIs. The server runs on `http://localhost:4000` and uses persistent MongoDB for data storage. The application features real PDF text extraction, LLM pipeline integration with Gemini API, and comprehensive AI evaluation capabilities.

## Table of Contents

- [Base URL](#base-url)
- [Authentication](#authentication)
- [API Endpoints](#api-endpoints)
- [Health Check](#health-check)
- [Authentication Endpoints](#authentication-endpoints)
- [Assignment Endpoints](#assignment-endpoints)
- [Submission Endpoints](#submission-endpoints)
- [PDF Submission Endpoints](#pdf-submission-endpoints)
- [Evaluation Endpoints](#evaluation-endpoints)
- [JSON Assignment Endpoints](#json-assignment-endpoints)
- [Error Handling](#error-handling)
- [Response Formats](#response-formats)

## Base URL
```
http://localhost:4000
```

## Authentication
Most APIs require authentication using Bearer tokens. Include the token in the Authorization header:
```
Authorization: Bearer <your_token>
```

## API Endpoints

### Health Check
**GET** `/health`
- **Description**: Check if the server is running
- **Authentication**: None required
- **Response**:
```json
{
  "ok": true,
  "timestamp": "2025-08-28T11:03:23.258Z",
  "environment": "development",
  "llmService": "real/gemini",
  "pdfProcessing": "pdf2json",
  "database": "mongodb"
}
```

### Authentication APIs

#### Register User
**POST** `/api/auth/register`
- **Description**: Register a new user
- **Authentication**: None required
- **Request Body**:
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe",
  "role": "educator",
  "institution": "University Name"
}
```
- **Response**:
```json
{
  "token": "generated_token",
  "role": "educator",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "educator",
    "institution": "University Name",
    "profile_image": null,
    "lastLogin": "2025-08-28T11:03:23.258Z"
  }
}
```
- **Error Responses**:
  - `400` - Email already exists
  - `400` - Invalid input data

#### Login User
**POST** `/api/auth/login`
- **Description**: Login with email and password
- **Authentication**: None required
- **Request Body**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```
- **Response**: Same as register response
- **Error Responses**:
  - `401` - Invalid credentials
  - `400` - Invalid input data

#### Get Current User
**GET** `/api/auth/me`
- **Description**: Get current user profile
- **Authentication**: Required
- **Response**:
```json
{
  "id": "user_id",
  "email": "user@example.com",
  "name": "John Doe",
  "role": "educator",
  "institution": "University Name",
  "profile_image": "/uploads/profile_123.jpg",
  "lastLogin": "2025-08-28T11:03:23.258Z",
  "created_at": "2025-08-28T11:03:23.258Z"
}
```

#### Update Profile
**PUT** `/api/auth/profile`
- **Description**: Update user profile (name, email, institution)
- **Authentication**: Required
- **Request Body**:
```json
{
  "name": "Updated Name",
  "email": "newemail@example.com",
  "institution": "Updated University",
  "role": "admin"
}
```
- **Notes**: 
  - Email changes are validated for uniqueness
  - Role changes only allowed for admin users
  - All fields are optional
  - Email validation prevents empty emails
- **Response**: Same as GET /api/auth/me

#### Upload Profile Image
**POST** `/api/auth/profile/upload-image`
- **Description**: Upload a profile image
- **Authentication**: Required
- **Content-Type**: `multipart/form-data`
- **Request Body**: Form data with `image` field containing the image file
- **File Requirements**:
  - Supported formats: PNG, JPG, JPEG, GIF, WEBP
  - Maximum size: 5MB
- **Response**:
```json
{
  "message": "Profile image uploaded successfully",
  "profile_image": "/uploads/profile_123.jpg"
}
```
- **Error Responses**:
  - `400` - Invalid file type or size
  - `500` - Upload failed

### Assignment Management APIs

#### List Assignments
**GET** `/api/assignments`
- **Description**: Get all assignments for the current user
- **Authentication**: Required
- **Response**:
```json
[
  {
    "id": "assignment_id",
    "title": "Assignment Title",
    "unit_code": "UNIT101",
    "description": "Assignment description",
    "due_at": "2025-12-31T00:00:00.000Z",
    "owner_id": "user_id",
    "isPublished": false,
    "maxSubmissions": 1,
    "submissionCount": 5,
    "created_at": "2025-08-28T11:03:23.258Z",
    "updated_at": "2025-08-28T11:03:23.258Z"
  }
]
```

#### Create Assignment
**POST** `/api/assignments`
- **Description**: Create a new assignment
- **Authentication**: Required
- **Request Body**:
```json
{
  "title": "Assignment Title",
  "unit_code": "UNIT101",
  "description": "Assignment description",
  "due_at": "2025-12-31",
  "prompt_text": "Assignment prompt",
  "rubric_criteria": {}
}
```
- **Response**: Assignment object

#### Get Assignment
**GET** `/api/assignments/:id`
- **Description**: Get specific assignment details
- **Authentication**: Required (must own the assignment)
- **Response**: Assignment object
- **Error**: 404 if assignment not found or not owned by user

#### Update Assignment
**PUT** `/api/assignments/:id`
- **Description**: Update an assignment
- **Authentication**: Required (must own the assignment)
- **Request Body**: Same as create assignment
- **Response**: Updated assignment object

#### Delete Assignment
**DELETE** `/api/assignments/:id`
- **Description**: Delete an assignment
- **Authentication**: Required (must own the assignment)
- **Response**: 204 No Content

#### Submit to Assignment
**POST** `/api/assignments/:id/submit`
- **Description**: Submit a student submission to an assignment
- **Authentication**: Required (must own the assignment)
- **Request Body**:
```json
{
  "student_id": "STU001",
  "student_name": "Student Name",
  "content": "Submission content",
  "file_url": "https://example.com/file.pdf",
  "chat_log": "Chat conversation"
}
```
- **Response**: Submission object with AI evaluation

### PDF Submission APIs

#### Submit PDF
**POST** `/api/pdf-submission/submit`
- **Description**: Upload and analyze a PDF submission with real text extraction
- **Authentication**: Required
- **Content-Type**: `multipart/form-data`
- **Request Body**: Form data with fields:
  - `file`: PDF file (required, max 10MB)
  - `assignment_id`: Assignment ID (required)
  - `student_id`: Student ID (required)
  - `student_name`: Student name (optional)
- **Response**:
```json
{
  "id": "submission_id",
  "assignment_id": "assignment_id",
  "student_id": "STU001",
  "student_name": "Student Name",
  "content": "Extracted PDF text content...",
  "file_url": "/uploads/submissions/submission-123.pdf",
  "status": "submitted",
  "submitted_at": "2025-08-28T11:03:23.258Z",
  "evaluation": {
    "classification": {
      "label": "Human",
      "rationale": "The submission shows natural writing patterns..."
    },
    "confidence": 0.95,
    "rubric_scores": {
      "content_quality": "good",
      "authenticity": "excellent",
      "writing_style": "average"
    },
    "llm_feedback": "This submission demonstrates good understanding..."
  },
  "created_at": "2025-08-28T11:03:23.258Z",
  "updated_at": "2025-08-28T11:03:23.258Z"
}
```

#### Get PDF Submission
**GET** `/api/pdf-submission/:id`
- **Description**: Get PDF submission details with extracted content
- **Authentication**: Required
- **Response**: PDF submission object with real extracted content

### Submission Management APIs

#### List Submissions
**GET** `/api/submissions`
- **Description**: Get all submissions for assignments owned by the user
- **Authentication**: Required
- **Response**:
```json
[
  {
    "id": "submission_id",
    "assignment_id": "assignment_id",
    "student_id": "STU001",
    "student_name": "Student Name",
    "content": "Submission content (real extracted PDF text)",
    "status": "submitted",
    "submitted_at": "2025-08-28T11:03:23.258Z",
    "reviewed_at": "2025-08-28T11:03:23.258Z",
    "reviewed_by": "user_id",
    "assignment": {
      "title": "Assignment Title",
      "unit_code": "UNIT101"
    },
    "evaluation": {
      "classification": {
        "label": "Human",
        "rationale": "Natural writing patterns detected..."
      },
      "confidence": 0.95,
      "rubric_scores": {
        "content_quality": "good",
        "authenticity": "excellent",
        "writing_style": "average"
      },
      "llm_feedback": "AI generated feedback",
      "teacher_notes": "Teacher's notes",
      "evaluation_history": []
    },
    "created_at": "2025-08-28T11:03:23.258Z",
    "updated_at": "2025-08-28T11:03:23.258Z"
  }
]
```

#### Get Submission
**GET** `/api/submissions/:id`
- **Description**: Get specific submission details
- **Authentication**: Required (must own the assignment)
- **Response**: Submission object

#### Update Submission Status
**PATCH** `/api/submissions/:id/status`
- **Description**: Update submission status and teacher notes
- **Authentication**: Required (must own the assignment)
- **Request Body**:
```json
{
  "status": "reviewed",
  "teacher_notes": "Excellent work! This submission shows good understanding."
}
```
- **Status Options**: `draft`, `submitted`, `reviewed`, `needs_followup`, `archived`
- **Response**: Updated submission object with evaluation data

#### Update AI Feedback
**PATCH** `/api/submissions/:id/ai-feedback`
- **Description**: Update AI feedback for a submission (educators can edit AI feedback)
- **Authentication**: Required (must own the assignment)
- **Request Body**:
```json
{
  "llm_feedback": "Updated AI feedback content"
}
```
- **Response**: Updated submission object with modified AI feedback
- **Notes**: This allows educators to modify the AI-generated feedback

#### Update Submission
**PUT** `/api/submissions/:id`
- **Description**: Update submission details
- **Authentication**: Required (must own the assignment)
- **Request Body**:
```json
{
  "student_id": "STU001",
  "student_name": "Student Name",
  "content": "Updated content",
  "status": "reviewed"
}
```
- **Response**: Updated submission object

#### Delete Submission
**DELETE** `/api/submissions/:id`
- **Description**: Delete a submission
- **Authentication**: Required (must own the assignment)
- **Response**: 204 No Content

### User Management APIs (Admin Only)

#### List Users
**GET** `/api/users`
- **Description**: Get all users in the system
- **Authentication**: Required (Admin only)
- **Response**:
```json
[
  {
    "id": "user_id",
    "email": "user@example.com",
    "name": "User Name",
    "role": "educator",
    "institution": "University Name",
    "profile_image": "/uploads/profile_123.jpg",
    "lastLogin": "2025-08-28T11:03:23.258Z",
    "created_at": "2025-08-28T11:03:23.258Z"
  }
]
```

#### Get User
**GET** `/api/users/:id`
- **Description**: Get specific user details
- **Authentication**: Required (Admin only)
- **Response**: User object

#### Update User
**PUT** `/api/users/:id`
- **Description**: Update user details
- **Authentication**: Required (Admin only)
- **Request Body**:
```json
{
  "name": "Updated Name",
  "email": "newemail@example.com",
  "role": "admin",
  "institution": "Updated University"
}
```
- **Response**: Updated user object

#### Delete User
**DELETE** `/api/users/:id`
- **Description**: Delete a user
- **Authentication**: Required (Admin only)
- **Response**:
```json
{
  "message": "User deleted successfully"
}
```

### LLM Pipeline APIs (Real Implementation)

#### Get Rubric Score
**POST** `/llm/rubric-score`
- **Description**: Get comprehensive AI evaluation including classification, rubric scores, and feedback
- **Authentication**: Required
- **Request Body**:
```json
{
  "prompt_text": "Assignment prompt",
  "student_submission": "Student's submission content (real extracted PDF text)"
}
```
- **Response**:
```json
{
  "classification": {
    "label": "Human",
    "rationale": "The submission shows natural writing patterns and personal insights..."
  },
  "confidence": 0.95,
  "rubric_scores": {
    "content_quality": "good",
    "authenticity": "excellent",
    "writing_style": "average"
  },
  "llm_feedback": "This submission demonstrates good understanding of the concepts..."
}
```

#### LLM Pipeline Health Check
**GET** `/llm/health`
- **Description**: Check LLM pipeline service health
- **Authentication**: Required
- **Response**:
```json
{
  "status": "healthy",
  "service": "llm-pipeline",
  "version": "1.0.0",
  "gemini_api": "connected"
}
```

### File Upload APIs

#### Serve Uploaded Files
**GET** `/uploads/:filename`
- **Description**: Serve uploaded profile images
- **Authentication**: None required
- **Response**: Image file
- **Notes**: Files are stored in the `uploads/` directory

## Error Responses

All APIs return consistent error responses:

```json
{
  "error": "Error message description"
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `204` - No Content
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## Data Models

### User
```typescript
interface User {
  id: string;
  email: string;
  name: string;
  role: 'educator' | 'admin';
  institution?: string;
  profile_image?: string;
  isActive: boolean;
  lastLogin?: Date;
  created_at: Date;
  updated_at: Date;
}
```

### Assignment
```typescript
interface Assignment {
  id: string;
  title: string;
  unit_code: string;
  description?: string;
  due_at: Date;
  owner_id: string;
  prompt_text?: string;
  rubric_criteria?: any;
  isPublished: boolean;
  maxSubmissions: number;
  submissionCount?: number;
  created_at: Date;
  updated_at: Date;
}
```

### Submission
```typescript
interface Submission {
  id: string;
  assignment_id: string;
  student_id: string;
  student_name?: string;
  content?: string; // Real extracted PDF text content
  file_url?: string;
  status: 'draft' | 'submitted' | 'reviewed' | 'needs_followup' | 'archived';
  chat_log?: string;
  prompt_text?: string;
  submitted_at?: Date;
  reviewed_at?: Date;
  reviewed_by?: string;
  assignment?: {
    title: string;
    unit_code: string;
  };
  evaluation?: {
    classification: {
      label: 'Human' | 'AI' | 'Hybrid';
      rationale: string;
    };
    confidence: number; // Typically 0.5 or 0.95 from Gemini API
    rubric_scores: {
      content_quality: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
      authenticity: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
      writing_style: 'excellent' | 'good' | 'average' | 'needs_improvement' | 'poor';
    };
    llm_feedback?: string;
    teacher_notes?: string;
    evaluation_history?: any[];
  };
  created_at: Date;
  updated_at: Date;
}
```

## Testing the APIs

You can test the APIs using curl or any HTTP client. Here are some examples:

### Register and Login
```bash
# Register a new user
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User","role":"educator"}'

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Update Profile
```bash
# Update profile (use token from login response)
curl -X PUT http://localhost:4000/api/auth/profile \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated Name","institution":"Updated University"}'
```

### Upload Profile Image
```bash
# Upload profile image (use token from login response)
curl -X POST http://localhost:4000/api/auth/profile/upload-image \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "image=@/path/to/your/image.jpg"
```

### Create Assignment
```bash
curl -X POST http://localhost:4000/api/assignments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Assignment","unit_code":"TEST101","description":"Test description","due_at":"2025-12-31"}'
```

### Submit to Assignment
```bash
curl -X POST http://localhost:4000/api/assignments/ASSIGNMENT_ID/submit \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"student_id":"STU001","student_name":"Test Student","content":"This is a test submission."}'
```

### Update Submission Status
```bash
curl -X PATCH http://localhost:4000/api/submissions/SUBMISSION_ID/status \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"reviewed","teacher_notes":"Excellent work! This submission shows good understanding."}'
```

### Update AI Feedback
```bash
curl -X PATCH http://localhost:4000/api/submissions/SUBMISSION_ID/ai-feedback \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"llm_feedback":"Updated AI feedback with educator modifications."}'
```

### Submit PDF
```bash
curl -X POST http://localhost:4000/api/pdf-submission/submit \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/your/submission.pdf" \
  -F "assignment_id=ASSIGNMENT_ID" \
  -F "student_id=STU001" \
  -F "student_name=Test Student"
```

### Test LLM Pipeline
```bash
curl -X POST http://localhost:4000/llm/rubric-score \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"prompt_text":"Evaluate this submission","student_submission":"This is a test submission content."}'
```

## Recent Updates

### Version 3.0 Changes
- **Real PDF Processing**: Implemented actual PDF text extraction using pdf2json library
- **LLM Pipeline Integration**: Real integration with Gemini API via FastAPI service
- **Standardized Rubric**: Updated to consistent dimensions (content_quality, authenticity, writing_style)
- **Real AI Classification**: Human/AI/Hybrid detection with confidence scores (0.5 or 0.95)
- **Enhanced PDF Upload**: Real text extraction and analysis for PDF submissions
- **LLM Service Health**: Health monitoring for LLM pipeline service
- **Real-time Evaluation**: Live AI evaluation with actual content analysis

### Database Schema Updates
- Submission content now contains real extracted PDF text
- Evaluation schema updated with standardized rubric dimensions
- Classification structure includes rationale and confidence scores
- Enhanced file storage for PDF submissions

## Notes

- The server uses persistent MongoDB database, so data persists across server restarts
- LLM APIs use real Gemini API integration via FastAPI pipeline service
- All timestamps are in ISO 8601 format
- PDF files are processed with real text extraction using pdf2json
- The server automatically generates real AI evaluation data when submissions are created
- Educators can edit AI feedback to provide more personalized responses
- For database setup instructions, see `DATABASE_SETUP.md`
- PDF uploads support PDF format up to 10MB with real text extraction
- LLM pipeline service runs on port 8000 and must be available for AI evaluation
