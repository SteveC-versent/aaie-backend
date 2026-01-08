# v2 Endpoints & STUD_MODE (Developer Guide)

This document describes the v2 API endpoints, how STUD_MODE (deterministic stub responses) is implemented, where the code lives, and how to run the backend in STUD_MODE for safe local development and testing.

**Files / Locations**
- v2 controllers: [backend/src/controllers/v2](backend/src/controllers/v2)
- v2 models: [backend/src/models/v2](backend/src/models/v2)
- STUD_MODE middleware: [backend/src/middleware/stud-mode.ts](backend/src/middleware/stud-mode.ts)
- Pipeline adapter (v2): [backend/src/services/pipeline-adapter-v2.ts](backend/src/services/pipeline-adapter-v2.ts)
- LLM pipeline client: [backend/src/services/llm-pipeline-service.ts](backend/src/services/llm-pipeline-service.ts)
- STUD stubs: [backend/src/stubs/v2/sample_responses.ts](backend/src/stubs/v2/sample_responses.ts)
- Interactive dev runner (server): [backend/src/server.ts](backend/src/server.ts)

**Purpose of STUD_MODE**
- STUD_MODE provides deterministic, safe, local responses for v2 LLM-driven endpoints so developers can exercise create → submit → evaluate → rc-profile → status flows without calling external LLMs or production data.
- It is strictly gated: enabled only when all of the following are true:
  - `STUD_MODE=true`
  - `API_VERSION=v2`
  - `NODE_ENV=development`

This prevents accidental use in production environments.

**How STUD_MODE works (high level)**
- `stud-mode.ts` middleware sets `res.locals.studMode = true` and attaches `res.locals.stubs` by dynamically importing `src/stubs/v2/sample_responses.ts`.
- Controllers call the v2 pipeline adapter (`pipeline-adapter-v2`) with an `opts` object: `{ studMode: res.locals.studMode, stubs: res.locals.stubs }`.
- The adapter short-circuits to stub functions (e.g., `getEvaluation`, `getRcProfile`) when `studMode` is enabled and returns deterministic responses shaped to match expected outputs.
- Controllers persist `evaluation`, `pipeline_status`, and `rc_profile` onto `SubmissionV2` documents. `metadata.stud_mode` is set in the submission flow by `submissions-controller.ts` only (single source of truth).

**Key v2 endpoints (implemented)**
- `POST /api/v2/assignments` — Create assignment (accepts `rubric`, `title`, `domain`, etc.).
- `POST /api/v2/assignments/:id/submit` — Submit assignment (requires `student_id`, `final_submission` or `chat_log`).
- `GET /api/v2/submissions/:id` — Fetch a submission (educator/admin access enforced).
- `POST /api/v2/submissions/:id/evaluate` — (Re-)run evaluation via pipeline adapter; persists `evaluation` and `pipeline_status` on submission.
- `POST /api/v2/submissions/:id/rc-profile` — (Re-)run RC profile generation via pipeline adapter; persists `rc_profile` and `pipeline_status` on submission.
- `PATCH /api/v2/submissions/:id/status` — Update submission status and optional `educator_notes`; this controller tags `metadata.stud_mode = true` when STUD_MODE is active.

**v2 DTOs (Data Transfer Objects)**

- Location: `backend/src/types/dto/v2` — Zod-based request/response DTOs generated for v2 routes.
- Purpose: DTOs validate incoming payloads (rubric shape, criterion ids, weights, chat role values, required `student_id`, etc.) so controllers can assume well-formed inputs.
- Middleware: Zod validation middleware is applied via the project's validation middleware (see `backend/src/middleware/validate.ts`), and is used across v2 routes to return clean 4xx errors on invalid request bodies.

**Interactive v2 STUD Flow (server.ts) — Auth note**

- The interactive v2 STUD runner in `backend/src/server.ts` exercises create → submit → evaluate → rc-profile → status flows from the browser page.
- Important: the interactive page requires an authenticated token for endpoints that enforce educator permissions. Before clicking "Run v2 STUD Flow" you must obtain a token by calling the login endpoint (`POST /api/auth/login`) via the page's Login form or programmatically. The interactive UI stores the token in the page state and sends it in `Authorization: Bearer <token>` headers for subsequent v2 requests.
- If you need a quick dev token, use the Register or Login forms in the interactive page, or generate a token via the backend helper in `src/middleware/token-auth.ts` (development-only).

**Notes on metadata handling**
- `metadata.stud_mode` is intentionally set only once in the v2 flow (in `submissions-controller.ts`), ensuring a single place to identify and clean test documents.
- `rc-profile-controller.ts` no longer sets `metadata` (avoids duplication and race conditions when embedding `chat_log`/`rc_profile`).

**Assignment description mapping (frontend ↔ LLM pipeline)**

- Context: the LLM pipeline contract expects an `assignment_description` field (the canonical task text). Historically, the frontend used `description` which would lead to mismatches when building LLM prompts.
- Implementation (centralized):
  - Outbound to LLM: `backend/src/services/pipeline-adapter-v2.ts` constructs the `LLMEvalRequest.prompt` by preferring `assignment_description` and falling back to `description` when `assignment_description` is not present. This ensures the LLM always receives the intended task context.
  - Inbound to frontend: `backend/src/controllers/v2/assignments-controller.ts` normalizes assignment objects returned to clients by ensuring a `description` field exists (copied from `assignment_description` when necessary). This lets the frontend continue using `description` while the backend adheres to the v2 API contract.
- Rationale: centralizing the mapping in the pipeline adapter guarantees consistent prompt construction across controllers (evaluate and rc-profile). Normalizing responses avoids breaking frontend consumers while teams migrate to the v2 contract.

Note: If the future plan is to adopt the v2 contract on the frontend, remove the normalization and return `assignment_description` directly from controllers.

**Running locally with STUD_MODE (recommended for dev)**
PowerShell (example):

```powershell
$env:USE_IN_MEMORY_DB='true'
$env:STUD_MODE='true'
$env:API_VERSION='v2'
$env:NODE_ENV='development'
npm run dev
```

Or set the environment variables in .env and start the dev server. The interactive API page at `http://localhost:4000` will show the "v2 STUD_MODE Dev Flow" section when these envs are set; click "Run v2 STUD Flow" to exercise the end-to-end flow.

**Curl examples**
Create assignment (minimal):

```bash
curl -X POST http://localhost:4000/api/v2/assignments \
  -H 'Content-Type: application/json' \
  -d '{ "title": "DEV v2 Assignment", "unit_code": "DEV100", "description": "Dev flow assignment", "due_date": "2026-12-31T23:59:00Z", "rubric": { "rubric_id": "dev_rubric", "criteria": [ { "criterion_id": "c1", "name": "Content", "weight": 100, "performance_descriptors": { "excellent": "Excellent", "good": "Good", "average": "Average" } } ] } }'
```

Submit to assignment (minimal):

```bash
curl -X POST http://localhost:4000/api/v2/assignments/<ASSIGNMENT_ID>/submit \
  -H 'Content-Type: application/json' \
  -d '{ "student_id": "dev_student_1", "student_name": "Dev Student", "final_submission": "This is a dev submission.", "chat_log": [{ "role": "user", "message": "This is a dev submission." }] }'
```

Re-run rc-profile (dev/stubbed):

```bash
curl -X POST http://localhost:4000/api/v2/submissions/<SUBMISSION_ID>/rc-profile
```

**Cleaning up STUD_MODE test data**
- Test documents are tagged with `metadata.stud_mode = true` on `AssignmentV2` and `SubmissionV2` (search and remove using this flag):

```js
// Mongo shell example
db.submissionv2.deleteMany({ 'metadata.stud_mode': true });
db.assignmentv2.deleteMany({ 'metadata.stud_mode': true });
```

## Reference
- v2 API Documtation `Backend Documentation\api-contracts\README_API_v2.md`
- Backend API Contract `Backend Documentation\api-contracts\backend-v2.openapi.yaml`