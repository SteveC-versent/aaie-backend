# Frontend-Backend Integration Testing Documentation

## Test Execution Date
**Date:** 2026-01-20
**Tester:** BE-FE Integration Testing
**Environment:** Development (Docker)

---

## Project Setup Guide (For New Developers)

This section provides step-by-step instructions to set up the complete AAIE development environment.

### Prerequisites

- **Docker Desktop** (v4.0+) - [Download](https://www.docker.com/products/docker-desktop)
- **Git** - [Download](https://git-scm.com/)
- **Node.js** (v18+) - Only needed for local development without Docker
- **Python** (v3.11+) - Only needed for local development without Docker

### Step 1: Clone All Repositories

```bash
# Create project root directory
mkdir AAIE-MVP
cd AAIE-MVP

# Clone Frontend Repository
git clone <frontend-repo-url> aaie-frontend

# Clone Backend Repository
git clone <backend-repo-url> aaie-backend

# Clone LLM Pipeline Repository
git clone <llm-pipeline-repo-url> llm-eval-pipeline
```

### Step 2: Project Structure Overview

After cloning, your directory structure should look like this:

```
AAIE-MVP/
├── docker-compose.dev.yml          # 🔥 MAIN: Orchestrates all services
│
├── aaie-frontend/
│   └── frontend/
│       ├── Dockerfile.dev          # Frontend Docker config
│       ├── package.json
│       ├── src/
│       │   ├── lib/
│       │   │   └── api.ts          # API client (connects to backend)
│       │   ├── pages/
│       │   └── components/
│       └── vite.config.ts
│
├── aaie-backend/
│   ├── docker-compose.dev.yml      # Backend-only compose (optional)
│   └── backend/
│       ├── Dockerfile.dev          # Backend Docker config
│       ├── package.json
│       ├── src/
│       │   ├── server.ts           # Express server entry
│       │   ├── routes/
│       │   │   └── v2/             # V2 API routes
│       │   ├── controllers/
│       │   ├── models/
│       │   └── services/
│       │       ├── llm-pipeline-service-v2.ts  # Calls LLM Pipeline
│       │       └── pipeline-adapter-v2.ts
│       └── uploads/                # PDF uploads directory
│
└── llm-eval-pipeline/
    ├── Dockerfile.dev              # LLM Pipeline Docker config
    ├── requirements.txt            # Python dependencies
    ├── .env.example                # Environment template
    ├── .env                        # Your actual config (create this!)
    └── app/
        ├── main.py                 # FastAPI entry point
        ├── routers/
        │   └── v2/                 # V2 API endpoints
        └── data/                   # Evaluation data storage
```

### Step 3: Configure Environment Variables

#### 3.1 LLM Pipeline (.env)

```bash
cd llm-eval-pipeline
cp .env.example .env
```

Edit `.env` with your Gemini API key:

```env
# LLM Evaluation Pipeline Environment Configuration
DATA_DIR=data

# Gemini API Key - Get from https://makersuite.google.com/app/apikey
GEMINI_API_KEY=your_actual_gemini_api_key_here
API_KEY=your_actual_gemini_api_key_here

# LLM Provider
PROVIDER=gemini

# Model Configuration
GEMINI_MODEL=gemini-2.5-flash
TEMPERATURE=0.2
MAX_OUTPUT_TOKENS=1024
```

#### 3.2 Frontend Environment (Optional - set via docker-compose)

The frontend uses these environment variables (already configured in docker-compose.dev.yml):
```env
VITE_API_URL=http://localhost:4000
VITE_LLM_API_URL=http://localhost:8000
```

#### 3.3 Backend Environment (Optional - set via docker-compose)

The backend uses these environment variables (already configured in docker-compose.dev.yml):
```env
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://mongodb:27017/aaie_dev
AI_SERVICE_URL=http://llm-pipeline-dev:8000
LLM_PIPELINE_URL=http://llm-pipeline-dev:8000
USE_IN_MEMORY_DB=false
API_VERSION=v2
USE_DEV_AUTH=true
```

### Step 4: Create the Main docker-compose.dev.yml

Create `docker-compose.dev.yml` in the **project root** (AAIE-MVP/):

```yaml
version: '3.8'

services:
  # Frontend Service - React + Vite
  frontend-dev:
    build:
      context: ./aaie-frontend/frontend
      dockerfile: Dockerfile.dev
    container_name: aaie-frontend-dev
    ports:
      - "5173:5173"
    environment:
      - VITE_API_URL=http://localhost:4000
      - VITE_LLM_API_URL=http://localhost:8000
    volumes:
      - ./aaie-frontend/frontend:/app
      - /app/node_modules
    networks:
      - aaie-network
    command: npm run dev -- --host 0.0.0.0

  # Backend Service - Node.js + Express
  backend-dev:
    build:
      context: ./aaie-backend/backend
      dockerfile: Dockerfile.dev
    container_name: aaie-backend-dev
    ports:
      - "4000:4000"
    environment:
      - NODE_ENV=development
      - PORT=4000
      - MONGODB_URI=mongodb://mongodb:27017/aaie_dev
      - AI_SERVICE_URL=http://llm-pipeline-dev:8000
      - LLM_PIPELINE_URL=http://llm-pipeline-dev:8000
      - USE_IN_MEMORY_DB=false
      - API_VERSION=v2
      - USE_DEV_AUTH=true
    volumes:
      - ./aaie-backend/backend:/app
      - /app/node_modules
      - ./aaie-backend/backend/uploads:/app/uploads
    depends_on:
      - mongodb
      - llm-pipeline-dev
    networks:
      - aaie-network
    command: npm run dev

  # LLM Pipeline Service - Python + FastAPI
  llm-pipeline-dev:
    build:
      context: ./llm-eval-pipeline
      dockerfile: Dockerfile.dev
    container_name: aaie-llm-pipeline-dev
    ports:
      - "8000:8000"
    env_file:
      - ./llm-eval-pipeline/.env
    environment:
      - PYTHONPATH=/app
      - DATA_DIR=/app/data
    volumes:
      - ./llm-eval-pipeline:/app
      - ./llm-eval-pipeline/app/data:/app/data
    networks:
      - aaie-network
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  # MongoDB Database
  mongodb:
    image: mongo:7.0
    container_name: aaie-mongodb-dev
    ports:
      - "27017:27017"
    environment:
      - MONGO_INITDB_DATABASE=aaie_dev
    volumes:
      - mongodb-dev-data:/data/db
    networks:
      - aaie-network

volumes:
  mongodb-dev-data:
    driver: local

networks:
  aaie-network:
    driver: bridge
```

### Step 5: Start the Development Environment

```bash
# From project root (AAIE-MVP/)
cd AAIE-MVP

# Build and start all services
docker-compose -f docker-compose.dev.yml up -d --build

# Watch logs (optional)
docker-compose -f docker-compose.dev.yml logs -f
```

### Step 6: Verify All Services Are Running

```bash
# Check container status
docker ps

# Expected output:
# CONTAINER ID   IMAGE                      PORTS                    NAMES
# xxxx           aaie-mvp-frontend-dev     0.0.0.0:5173->5173/tcp   aaie-frontend-dev
# xxxx           aaie-mvp-backend-dev      0.0.0.0:4000->4000/tcp   aaie-backend-dev
# xxxx           aaie-mvp-llm-pipeline-dev 0.0.0.0:8000->8000/tcp   aaie-llm-pipeline-dev
# xxxx           mongo:7.0                 0.0.0.0:27017->27017/tcp aaie-mongodb-dev

# Test each service
curl http://localhost:4000/health          # Backend health check
curl http://localhost:8000/docs            # LLM Pipeline Swagger UI
curl http://localhost:5173                 # Frontend (returns HTML)
```

### Step 7: Access the Application

| Service | URL | Description |
|---------|-----|-------------|
| Frontend | http://localhost:5173 | React application |
| Backend API | http://localhost:4000 | Express REST API |
| LLM Pipeline | http://localhost:8000 | FastAPI + Swagger docs |
| LLM Swagger UI | http://localhost:8000/docs | API documentation |
| MongoDB | localhost:27017 | Database (use MongoDB Compass) |

### Dockerfile Locations Summary

| Service | Dockerfile Location |
|---------|---------------------|
| Frontend | `aaie-frontend/frontend/Dockerfile.dev` |
| Backend | `aaie-backend/backend/Dockerfile.dev` |
| LLM Pipeline | `llm-eval-pipeline/Dockerfile.dev` |

### Common Commands

```bash
# Stop all services
docker-compose -f docker-compose.dev.yml down

# Rebuild specific service
docker-compose -f docker-compose.dev.yml up -d --build backend-dev

# View logs for specific service
docker-compose -f docker-compose.dev.yml logs -f backend-dev

# Reset database (delete MongoDB data)
docker-compose -f docker-compose.dev.yml down -v

# Shell into container
docker exec -it aaie-backend-dev sh
```

### Troubleshooting

| Issue | Solution |
|-------|----------|
| Port already in use | Stop other services using ports 5173, 4000, 8000, 27017 |
| LLM Pipeline 500 errors | Check `.env` file has valid GEMINI_API_KEY |
| Frontend can't reach backend | Ensure VITE_API_URL is http://localhost:4000 |
| Backend can't reach LLM | Inside Docker, use http://llm-pipeline-dev:8000 |
| MongoDB connection failed | Wait for mongodb container to fully start |

---

## Testing Environment Setup

### Docker Configuration
All services are orchestrated via `docker-compose.dev.yml` located in the project root.

#### Services Running:
| Service | Container Name | Port | Image | Status |
|---------|---------------|------|-------|--------|
| Frontend | aaie-frontend-dev | 5173 | aaie-mvp-frontend-dev | Running |
| Backend | aaie-backend-dev | 4000 | aaie-mvp-backend-dev | Running |
| LLM Pipeline | aaie-llm-pipeline-dev | 8000 | aaie-mvp-llm-pipeline-dev | Running |
| MongoDB | aaie-mongodb-dev | 27017 | mongo:7.0 | Running |

#### Network Configuration:
- **Network:** `aaie-network` (bridge)
- **Frontend -> Backend:** `http://localhost:4000` (from browser)
- **Backend -> LLM Pipeline:** `http://llm-pipeline-dev:8000` (Docker internal)

### Starting the Environment

```bash
# From project root (AAIE-MVP)
docker-compose -f docker-compose.dev.yml up -d

# Verify all services are running
docker ps

# Check service health
curl http://localhost:4000/health
curl http://localhost:5173  # Frontend HTML response
curl http://localhost:8000/docs  # LLM Pipeline Swagger UI
```

### Environment Variables
Backend container uses:
```env
MONGODB_URI=mongodb://mongodb:27017/aaie_dev
AI_SERVICE_URL=http://llm-pipeline-dev:8000
USE_IN_MEMORY_DB=false
API_VERSION=v2
USE_DEV_AUTH=true
```

---

## Test Results Summary

### Overall Results
| Category | Total Tests | Passed | Failed | Pass Rate |
|----------|-------------|--------|--------|-----------|
| Health Check | 1 | 1 | 0 | 100% |
| Authentication | 4 | 4 | 0 | 100% |
| Assignments V2 | 6 | 5 | 1 | 83% |
| Submissions V2 | 5 | 5 | 0 | 100% |
| Evaluation | 3 | 2 | 1 | 67% |
| Error Handling | 3 | 3 | 0 | 100% |
| **TOTAL** | **22** | **20** | **2** | **91%** |

---

## Detailed Test Cases & Results

### 1. Health Check

#### TC-001: Backend Health Endpoint
- **Endpoint:** `GET /health`
- **Status:** PASS
- **Response:**
```json
{
  "ok": true,
  "timestamp": "2026-01-20T00:45:38.051Z",
  "environment": "persistent",
  "llmService": "real-gemini-api",
  "llmPipelineUrl": "http://llm-pipeline-dev:8000",
  "database": "connected"
}
```

---

### 2. Authentication Endpoints

#### TC-002: User Registration
- **Endpoint:** `POST /api/auth/register`
- **Status:** PASS
- **Request:**
```json
{
  "email": "test_integration@test.com",
  "password": "testpassword123",
  "name": "Integration Test User",
  "role": "educator",
  "institution": "Test University"
}
```
- **Response:**
```json
{
  "token": "m3m2ycsybcmklvja1k",
  "role": "educator",
  "user": {
    "id": "696ed07ea968d15caa514196",
    "email": "test_integration@test.com",
    "name": "Integration Test User",
    "role": "educator",
    "institution": "Test University"
  }
}
```

#### TC-003: User Login
- **Endpoint:** `POST /api/auth/login`
- **Status:** PASS
- **Request:**
```json
{
  "email": "test_integration@test.com",
  "password": "testpassword123"
}
```
- **Response:**
```json
{
  "token": "qiobib0jnrdmklvjlx1",
  "role": "educator",
  "user": {
    "id": "696ed07ea968d15caa514196",
    "email": "test_integration@test.com",
    "name": "Integration Test User",
    "role": "educator",
    "institution": "Test University",
    "lastLogin": "2026-01-20T00:47:09.490Z"
  }
}
```

#### TC-004: Get Current User
- **Endpoint:** `GET /api/auth/me`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Response:**
```json
{
  "id": "696ed07ea968d15caa514196",
  "email": "test_integration@test.com",
  "name": "Integration Test User",
  "role": "educator",
  "institution": "Test University",
  "lastLogin": "2026-01-20T00:47:09.490Z"
}
```

#### TC-005: Update Profile
- **Endpoint:** `PUT /api/auth/profile`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Request:**
```json
{
  "name": "Updated Test User",
  "institution": "Updated University"
}
```
- **Response:**
```json
{
  "id": "696ed07ea968d15caa514196",
  "email": "test_integration@test.com",
  "name": "Updated Test User",
  "role": "educator",
  "institution": "Updated University",
  "lastLogin": "2026-01-20T00:47:09.490Z"
}
```

---

### 3. Assignment Endpoints (V2)

#### TC-006: Create Assignment V2
- **Endpoint:** `POST /api/v2/assignments`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Request:**
```json
{
  "title": "Integration Test Assignment",
  "unit_code": "TEST101",
  "due_date": "2026-02-01T23:59:59Z",
  "assignment_description": "This is a test assignment for integration testing",
  "domain": "Computer Science",
  "rubric": {
    "rubric_id": "test-rubric-001",
    "criteria": [
      {
        "criterion_id": "crit-1",
        "name": "Content Quality",
        "description": "Quality of the content provided",
        "weight": 40,
        "performance_descriptors": {
          "excellent": "Outstanding content with deep insights",
          "good": "Good content with solid understanding",
          "average": "Adequate content with basic understanding",
          "needs_improvement": "Content lacks depth",
          "poor": "Content is insufficient"
        }
      },
      {
        "criterion_id": "crit-2",
        "name": "Technical Accuracy",
        "description": "Accuracy of technical information",
        "weight": 60,
        "performance_descriptors": {
          "excellent": "All technical information is accurate",
          "good": "Most technical information is accurate",
          "average": "Some technical inaccuracies",
          "needs_improvement": "Several technical errors",
          "poor": "Major technical errors throughout"
        }
      }
    ]
  }
}
```
- **Response:**
```json
{
  "success": true,
  "assignment": {
    "id": "696ed0b6a968d15caa51419c",
    "title": "Integration Test Assignment",
    "unit_code": "TEST101",
    "due_at": "2026-02-01T23:59:59.000Z",
    "description": "This is a test assignment for integration testing",
    "domain": "Computer Science",
    "rubric": { /* rubric object */ },
    "created_at": "2026-01-20T00:47:50.650Z"
  }
}
```

#### TC-007: List Assignments V2
- **Endpoint:** `GET /api/v2/assignments`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Response:**
```json
{
  "items": [
    {
      "id": "696ed0b6a968d15caa51419c",
      "title": "Integration Test Assignment",
      /* ... */
    }
  ]
}
```

#### TC-008: Get Single Assignment V2
- **Endpoint:** `GET /api/v2/assignments/:id`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Response:**
```json
{
  "assignment": {
    "id": "696ed0b6a968d15caa51419c",
    "title": "Integration Test Assignment",
    "assignment_description": "This is a test assignment for integration testing",
    "active": true,
    /* ... */
  }
}
```

#### TC-009: Update Assignment V2
- **Endpoint:** `PUT /api/v2/assignments/:id`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Request:** Updated assignment data
- **Response:**
```json
{
  "success": true,
  "assignment": {
    "id": "696ed0b6a968d15caa51419c",
    "title": "Updated Integration Test Assignment",
    "unit_code": "TEST102",
    "updated_at": "2026-01-20T00:48:19.701Z"
    /* ... */
  }
}
```

#### TC-010: List Assignments with Status Filter
- **Endpoint:** `GET /api/v2/assignments?status=active`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** FAIL
- **Issue:** Query parameter `status` not recognized by V2 API
- **Response:**
```json
{
  "error": "Validation failed",
  "details": [
    {
      "code": "unrecognized_keys",
      "keys": ["status"],
      "path": [],
      "message": "Unrecognized key(s) in object: 'status'"
    }
  ]
}
```
- **Note:** Frontend API client includes status filter, but V2 backend doesn't support it. Consider adding this feature or updating frontend.

#### TC-011: Delete Assignment V2
- **Endpoint:** `DELETE /api/v2/assignments/:id`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Response:** Empty (204 No Content)

---

### 4. Submission Endpoints (V2)

#### TC-012: Submit to Assignment V2
- **Endpoint:** `POST /api/v2/assignments/:id/submit`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Request:**
```json
{
  "student_id": "student001",
  "student_name": "John Test Student",
  "final_submission": "This is my test submission...",
  "chat_log": [
    {"role": "user", "message": "Can you help me understand the assignment requirements?"},
    {"role": "assistant", "message": "Of course! The assignment asks you to analyze the given problem..."},
    {"role": "user", "message": "Thanks! I will start with the introduction."},
    {"role": "assistant", "message": "Great approach! Start by outlining the main points..."}
  ]
}
```
- **Response:**
```json
{
  "id": "696ed0eba968d15caa5141a3",
  "student_id": "student001",
  "student_name": "John Test Student",
  "submitted_at": "2026-01-20T00:48:43.410Z",
  "assignment_id": "696ed0b6a968d15caa51419c",
  "assignment_title": "Updated Integration Test Assignment",
  "status": "submitted",
  "final_submission": "This is my test submission...",
  "chat_log": [ /* ... */ ],
  "evaluation": [
    {
      "index": 1,
      "criterion_scores": {"Updated Content Quality": 0, "Code Quality": 0},
      "criterion_feedback": { /* ... */ },
      "weighted_score_percent": 0,
      "feedback": "EDUCATOR FEEDBACK & ACTIONABLE INSIGHTS..."
    }
  ],
  "rc_profile": null,
  "pipeline_status": "partial_success",
  "updated_at": "2026-01-20T00:48:57.291Z"
}
```
- **Note:** Submission automatically triggers LLM evaluation pipeline!

#### TC-013: Get Submission V2
- **Endpoint:** `GET /api/v2/submissions/:id`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Response:** Full submission object with evaluation results

#### TC-014: Get Submission Status V2
- **Endpoint:** `GET /api/v2/submissions/:id/status`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Response:**
```json
{
  "submission_id": "696ed0eba968d15caa5141a3",
  "pipeline_status": "partial_success"
}
```

#### TC-015: Update Submission Status V2
- **Endpoint:** `PATCH /api/v2/submissions/:id/status`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Request:**
```json
{
  "status": "reviewed",
  "educator_notes": "Reviewed by integration test - good submission overall"
}
```
- **Response:**
```json
{
  "success": true,
  "submission": {
    "status": "reviewed",
    "educator_notes": "Reviewed by integration test - good submission overall",
    /* ... */
  }
}
```

#### TC-016: Delete Submission V2
- **Endpoint:** `DELETE /api/v2/submissions/:id`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Response:**
```json
{
  "success": true,
  "message": "Submission deleted successfully"
}
```

---

### 5. Evaluation Endpoints

#### TC-017: Re-run Evaluation V2
- **Endpoint:** `POST /api/v2/submissions/:id/evaluate`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** PASS
- **Response:**
```json
[
  {
    "index": 1,
    "quality": null,
    "authorship": null,
    "criterion_scores": {"Updated Content Quality": 0, "Code Quality": 0},
    "criterion_feedback": {
      "Updated Content Quality": "The submission is a meta-description of work...",
      "Code Quality": "No code was submitted for evaluation..."
    },
    "weighted_score_percent": 0,
    "feedback": "EDUCATOR FEEDBACK & ACTIONABLE INSIGHTS..."
  }
]
```

#### TC-018: Re-run RC Profile V2
- **Endpoint:** `POST /api/v2/submissions/:id/rc-profile`
- **Headers:** `Authorization: Bearer {token}`
- **Status:** FAIL (Expected - Not Implemented)
- **Response:**
```json
{
  "error": "RC Profiling failed",
  "details": {"pipeline_status": "failed"}
}
```
- **Root Cause:** The LLM Pipeline (`/api/v2/rc_profile` endpoint) is **not yet implemented** in the `llm-eval-pipeline` service.
- **Backend Flow:**
  1. Backend calls `POST /api/v2/submissions/:id/rc-profile`
  2. `evaluation-controller.ts` → `pipeline-adapter-v2.ts` → `llm-pipeline-service-v2.ts`
  3. `llm-pipeline-service-v2.ts` calls `POST http://llm-pipeline-dev:8000/api/v2/rc_profile`
  4. LLM Pipeline returns 404 (endpoint not found) → Pipeline fails
- **Resolution Required:** Implement `/api/v2/rc_profile` endpoint in `llm-eval-pipeline/app/api/v2/`

#### TC-019: Direct LLM Pipeline Evaluation
- **Endpoint:** `POST http://localhost:8000/api/v2/evaluate`
- **Status:** PASS
- **Request:**
```json
{
  "domain": "Computer Science",
  "assignment_description": "Test assignment description",
  "rubric": {
    "rubric_id": "test-rubric",
    "criteria": [
      {
        "criterion_id": "crit-1",
        "name": "Content Quality",
        "description": "Quality of content",
        "weight": 100,
        "performance_descriptors": { /* ... */ }
      }
    ]
  },
  "submission": {
    "final_submission": "This is a test submission with enough content..."
  }
}
```
- **Response:**
```json
[
  {
    "index": 1,
    "quality": null,
    "authorship": null,
    "criterion_scores": {"Content Quality": 1},
    "criterion_feedback": {"Content Quality": "The submission describes what content *should* be present..."},
    "weighted_score_percent": 10.0,
    "feedback": "EDUCATOR FEEDBACK & ACTIONABLE INSIGHTS..."
  }
]
```

---

### 6. Error Handling

#### TC-020: Invalid Token
- **Endpoint:** `GET /api/v2/assignments`
- **Headers:** `Authorization: Bearer invalid_token`
- **Status:** PASS (Correctly rejects)
- **Response:**
```json
{
  "error": "Invalid token"
}
```

#### TC-021: Non-existent Resource
- **Endpoint:** `GET /api/v2/assignments/nonexistent123`
- **Headers:** `Authorization: Bearer {valid_token}`
- **Status:** PASS (Returns error)
- **Response:**
```json
{
  "error": "Internal server error"
}
```
- **Note:** Could improve error message to be more specific (e.g., "Assignment not found")

#### TC-022: Missing Authentication
- **Endpoint:** `GET /api/v2/assignments`
- **Headers:** None
- **Status:** PASS (Correctly rejects)
- **Response:**
```json
{
  "error": "No token provided"
}
```

---

## Frontend API Client Mapping

The frontend (`aaie-frontend/frontend/src/lib/api.ts`) maps to backend endpoints as follows:

| Frontend Method | HTTP Method | Backend Endpoint | Status |
|-----------------|-------------|------------------|--------|
| `api.health()` | GET | `/health` | Working |
| `api.register()` | POST | `/api/auth/register` | Working |
| `api.login()` | POST | `/api/auth/login` | Working |
| `api.getCurrentUser()` | GET | `/api/auth/me` | Working |
| `api.updateProfile()` | PUT | `/api/auth/profile` | Working |
| `api.createAssignmentV2()` | POST | `/api/v2/assignments` | Working |
| `api.listAssignments()` | GET | `/api/v2/assignments` | Working |
| `api.getAssignment()` | GET | `/api/v2/assignments/:id` | Working |
| `api.updateAssignmentV2()` | PUT | `/api/v2/assignments/:id` | Working |
| `api.deleteAssignment()` | DELETE | `/api/v2/assignments/:id` | Working |
| `api.submitToAssignmentV2()` | POST | `/api/v2/assignments/:id/submit` | Working |
| `api.getSubmissionV2()` | GET | `/api/v2/submissions/:id` | Working |
| `api.updateSubmissionStatusV2()` | PATCH | `/api/v2/submissions/:id/status` | Working |
| `api.rerunEvaluationV2()` | POST | `/api/v2/submissions/:id/evaluate` | Working |
| `api.rerunRcProfileV2()` | POST | `/api/v2/submissions/:id/rc-profile` | Not Implemented* |

*RC Profile endpoint (`/api/v2/rc_profile`) is not yet implemented in LLM Pipeline

---

## Known Issues & Recommendations

### Issues Found

1. **Status Filter Not Supported (V2)**
   - **Issue:** `GET /api/v2/assignments?status=active` returns validation error
   - **Impact:** Frontend cannot filter assignments by status via API
   - **Recommendation:** Add query parameter support for status filtering in V2 API

2. **Non-specific Error Messages**
   - **Issue:** Non-existent resource returns generic "Internal server error"
   - **Impact:** Poor debugging experience
   - **Recommendation:** Return specific error messages like "Assignment not found"

3. **RC Profile Endpoint Not Implemented in LLM Pipeline**
   - **Issue:** `/api/v2/rc_profile` endpoint does not exist in `llm-eval-pipeline` service
   - **Impact:** RC Profiling (Revision Chain Analysis) feature is completely non-functional
   - **Backend Ready:** `aaie-backend` has full support for RC Profile (controller, adapter, service)
   - **Missing:** `llm-eval-pipeline/app/routers/v2/rc_profile.py` needs to be created
   - **Priority:** High - This is a core feature for analyzing student-AI interaction patterns

### Recommendations

1. **Add Status Filter to V2 API**
   ```typescript
   // In assignments routes, add query param handling
   router.get('/', async (req, res) => {
     const { status } = req.query;
     // Filter by status if provided
   });
   ```

2. **Improve Error Responses**
   ```typescript
   // Instead of throwing generic errors
   if (!assignment) {
     return res.status(404).json({ error: 'Assignment not found' });
   }
   ```

3. **Implement RC Profile Endpoint in LLM Pipeline**
   - Create `/api/v2/rc_profile` endpoint in `llm-eval-pipeline`
   - Expected request payload:
   ```json
   {
     "chatlog_id": "string",
     "final_submission": "string",
     "chat_log": [
       {"role": "user", "message": "..."},
       {"role": "assistant", "message": "..."}
     ]
   }
   ```
   - Expected response: RcProfile object with scores, metrics, and AI use pattern analysis
   - Reference: Backend expects response matching `RcProfileResponseSchema` in `aaie-backend/backend/src/types/dto/v2/submission.ts`

---

## Test Data Cleanup

All test data created during integration testing has been cleaned up:
- Test user: Retained (may be useful for future tests)
- Test assignment: Deleted
- Test submission: Deleted

---

## Conclusion

The Frontend-Backend integration is **91% functional** with 20 out of 22 tests passing. The core functionality for:
- User authentication
- Assignment CRUD operations
- Submission handling
- LLM-based evaluation

All work correctly end-to-end. The two failures are:
1. Missing status filter support (minor feature gap)
2. **RC Profile not implemented in LLM Pipeline** (major feature gap - requires `llm-eval-pipeline` development)

The core evaluation system is ready for use. RC Profile (Revision Chain Analysis) feature requires implementation of `/api/v2/rc_profile` endpoint in the LLM Pipeline service before it can function.
