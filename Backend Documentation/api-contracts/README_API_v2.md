# AAIE Backend API Contracts V2 - First working demo MVP for T3-2025

This document outlines the required changes to Backend APIs developed in T2-2025 to support new features in T3-2025:
- Assignment evaluation: Per-criteria rubric grading and feedback generation.
- Revision chain analysis: Profiling student's chat log with LLM such as Gemini or ChatGPT.

The public API contract Version 2 for Frontend Clients can be found in `Backend Documentation/api-contracts/backend-v2.openapi.yaml`.

For reference, the API contract Version 1 can be found in `Backend Documentation/api-contracts/Backend API_DOCUMENTATION_v1.md`.

The below sections describe Version 2 (V2) flow for assignment creation and submission ingestion/evaluation required for the new features. 

## Assignment Creation V2
Before V2 evaluation can happen, an assignment must exist with a **Rubric** and a **Description**.

* **`POST /api/assignments`**
    * **Role in V2 Flow:** Stores the `rubric` and `assignment_description`. The V2 Evaluator will query the database for this assignment to retrieve these specific fields.
    * **Critical Fields:**
        * `rubric`: Must match the JSON structure expected by the V2 LLM (Criteria ID, descriptors, weights).
        * `assignment_description`: The task/question text. The LLM uses this context to understand what the student was asked to do. (Note: The explicit `prompt` field has been removed in V2).

* **`GET /api/assignments/:id`**
    * **Role in V2 Flow:** The frontend uses this to display the rubric to the educator *before* evaluation results come in.

## Submission Ingestion
The V2 pipelines need final submission **raw text** and **chat logs**. 

* **`POST /api/utils/parse-pdf`**
    * **Role in V2 Flow:** Helper for pre-submission PDF parsing.
    * **Behaviour:** The V2 pipeline requires the `final_submission` string. This endpoint extracts text from the PDF so the frontend can populate the preview. It does **not** save to the database.
    * **Important change:** The PDF upload and pre-parsing to text is incorporated to the submission creation V2. It is a standalone feature in V1 (`Insert File` button in the Frontend `Submissions` page).

* **`POST /api/assignments/:id/submit`**
    * **Role in V2 Flow:** The Core Trigger. Handles saving the submission and orchestrating the LLM analysis.
    * **Critical Fields:** * `final_submission`: The string text to be graded.
        * `chat_log`: The chat history array (optional). 
    * **Behavior:** This is a **blocking** request. The client waits for the LLM pipeline to finish so it can receive the grades immediately.

## V2 Workflow for Assignment Submission (Proposal)

**1. Frontend UI Flow**
* **PDF Upload:** User clicks "Upload PDF". Frontend calls `POST /api/utils/parse-pdf` and pastes the result into the "Student Work" text area.
* **Review:** Educator verifies the text in the "Student Work" area.
* **Submit:** User clicks Submit. Frontend sends one JSON payload to `POST /api/assignments/:id/submit` containing:
    * `final_submission`: (String from the text area)
    * `chat_log`: (Array from the chat interface)

**2. Backend Orchestration (Controller Logic)**
The backend controller handles the flow using `await` (Blocking Architecture):
1.  **Save:** Save `Submission` to MongoDB (Status: `submitted`).
2.  **Fetch Context:** Retrieve `assignment_description` and `rubric` from the Assignment collection.
3.  **Trigger 1 (Evaluate):** Controller calls AI service to perform submission evaluation (e.g., `AIServiceV2.evaluate()`).
4.  **Trigger 2 (RC Profile):** If `chat_log` is present, Controller calls AI service to perform analysis of RC Profile (e.g., `AIServiceV2.generateRcProfile()`).
5.  **Response:** Return `201 Created` with the Submission ID **AND** the Evaluation/Profile results in the response body.

**3. Handling Pipeline State & Partial Failures**
Since the workflow involves multiple external AI calls, the Backend must implement a **"Best Effort"** strategy. A failure in the optional AI pipeline should **not** prevent the Submission from being saved to the database.

The Controller must wrap the AI service calls in independent `try/catch` blocks and calculate the `pipeline_status` field dynamically:

* **`success`**: All requested pipelines (Evaluation + RC Profile) executed without error.
* **`partial_success`**: One pipeline succeeded, but the other failed.
    * *Example:* Evaluation returned grades, but RC Profile generation timed out or failed validation.
    * *Result:* The response body contains the `evaluation` object, but `rc_profile` is `null`.
* **`failed`**: The critical Evaluation pipeline failed, or the LLM service was entirely unreachable.

*Implementation Note:* Even if `pipeline_status` is `failed` or `partial_success`, the API should return **`201 Created`** as long as the student's submission was successfully saved to MongoDB. The Frontend is responsible for checking `pipeline_status` and displaying a "Retry" button or error message for the missing data.

**4. State Management**
* **`PATCH /api/submissions/:id/status`**
    * **Role in V2 Flow:** Post-evaluation workflow. Once V2 finishes grading, the educator reviews it. This endpoint allows the educator to move the status from `submitted` to `reviewed` or `needs_followup`, and save their own notes alongside the AI feedback.

### Summary of Data Flow V2 (High-level)

| Step | Action | Endpoint Used | Data Stored/Returned |
| :--- | :--- | :--- | :--- |
| **1** | Create Assignment (Landing Dashboard) | `POST /api/assignments` | `domain`, `assignment_description`, `rubric` and metadata |
| **2** | Prepare Submission Text (Opt - Landing Dashboard) | `POST /api/utils/parse-pdf` | Extract text from PDF for preview (Don't save to DB yet) |
| **3** | Submit Submission + Chat Log (Landing Dashboard)| `POST /api/assignments/:id/submit` | Saves Submission + Triggers V2 LLM Analysis |
| **4** | Processing (Internal Backend)| Backend calls Pipeline `evaluate` and `rc_profile` | Returns combined `SubmissionV2Response` |
| **5** | Review (Submission Dashboard) | `GET /api/submissions/:id` | Returns Submission + Evaluation + RC Profile |
| **6** | Decide (Finalise/Edit) | `PATCH /api/submissions/:id/status` | Educator updates notes and marks as `reviewed` |

### Proposed Action Plan for Developers
**Frontend:**
- Create a "Parse PDF" helper function.
- Ensure the main submit payload keys match the spec: `final_submission` (string) and `chat_log` (array).

**Backend:**
- Modify `assignments/:id/submit` to:
    - Accept `chat_log` in the body.
    - Lookup the Assignment to get the rubric/description.
    - `await aiService.evaluate()` and include the result in the response.
    - `await aiService.rcProfile()` (if chat log exists) and include the result.