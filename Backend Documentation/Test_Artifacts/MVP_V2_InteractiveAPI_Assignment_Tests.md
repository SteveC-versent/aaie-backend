# 📄 MVP V2 – Interactive API Assignment Tests

## 1. Test Overview

This document presents the test artifacts for the **Assignment-related backend APIs** of the **AAIE Backend V2** project.
The tests were conducted using the **Interactive Backend API Testing page**, as specified in the Teams Planner task.

The purpose of testing was to validate:

* Authentication enforcement
* Assignment lifecycle operations
* Submission lifecycle operations
* Correct handling of authorised and unauthorised requests

---

## 2. Test Environment

| Item           | Details                                        |
| -------------- | ---------------------------------------------- |
| Tester         | Agam Agarwal                                   |
| Date           | 21/01/2026                                     |
| Backend        | AAIE Backend V2                                |
| API Base URL   | [http://localhost:4000](http://localhost:4000) |
| Database       | MongoDB (local, Docker)                        |
| Testing Method | Interactive API Testing UI                     |
| Authentication | JWT-based (Auth API)                           |

---

## 3. Test Data Reference

Assignment data used in testing is based on the provided sample assignment specification:

* **Title:** A1: Multi-Factor Authentication Analysis
* **Unit Code:** SIT378 / SIT789
* **Description:** Evaluation of authentication and submission workflows
* **Student ID:** 222612828
* **Student Name:** Agam Agarwal

---

## 4. Test Cases

---

### ✅ Test Case 1: Create Assignment (Unauthenticated Request)

**Endpoint:**
`POST /assignments`

#### Expected Outcome

Unauthenticated requests should be rejected with an authorisation error.

#### Test Input

Assignment details submitted **without JWT token**.

#### Actual Outcome

* Status Code: `401`
* Response:

```json
{
  "error": "No token provided"
}
```

#### Analysis

The API correctly enforced authentication by rejecting unauthorised access. This confirms that assignment creation is protected by security middleware.

#### Result

✅ Pass (expected security behaviour)

#### Evidence

* [Create Assignment – Input](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/create_assignment_input.png)
* [Create Assignment – No Token Response](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/create_assignment_no_token_response.png)

---

### ✅ Test Case 2: User Authentication (Register & Login)

**Endpoints:**
`POST /auth/register`
`POST /auth/login`

#### Expected Outcome

* User registration succeeds
* Login returns a valid JWT token

#### Actual Outcome

* User registered successfully
* JWT token returned on login

#### Analysis

Authentication APIs functioned as expected, issuing a valid token for authorised operations.

#### Result

✅ Pass

#### Evidence

* [Login Input](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/login_input.png)
* [Login Response – Token](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/login_response_token.png)

---

### ✅ Test Case 3: Create Assignment (Authenticated Request)

**Endpoint:**
`POST /assignments`

#### Expected Outcome

* Assignment is created successfully
* Assignment ID is generated

#### Actual Outcome

* Status Code: `201`
* Assignment created with ID returned

#### Analysis

The authenticated request successfully created an assignment, confirming correct authorisation handling and data persistence.

#### Result

✅ Pass

#### Evidence

* [Create Assignment – Authenticated Response](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/create_assignment_response.png)

---

### ✅ Test Case 4: List Assignments

**Endpoint:**
`GET /assignments`

#### Expected Outcome

* List of assignments is returned
* Newly created assignment appears in the list

#### Actual Outcome

* Assignment list returned successfully

#### Analysis

The API correctly retrieved stored assignments, validating read functionality.

#### Result

✅ Pass

#### Evidence

* [List Assignments Response](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/list_assignments_response.png)

---

### ✅ Test Case 5: Submit to Assignment

**Endpoint:**
`POST /assignments/{id}/submit`

#### Expected Outcome

* Submission accepted
* Submission ID generated

#### Actual Outcome

* Submission created successfully
* Submission ID returned

#### Analysis

The submission workflow functioned correctly, accepting and storing student content.

#### Result

✅ Pass

#### Evidence

* [Submit Assignment – Input](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/submit_assignment_input.png)
* [Submit Assignment – Response](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/submit_assignment_response.png)

---

### ✅ Test Case 6: Get Submission Details

**Endpoint:**
`GET /submissions/{id}`

#### Expected Outcome

* Submission details retrieved
* Content and metadata match submitted values

#### Actual Outcome

* Submission details returned correctly

#### Analysis

This confirms persistence and retrieval of submission data after creation.

#### Result

✅ Pass

#### Evidence

* [Get Submission Response](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/get_submission_response.png)

---

### ✅ Test Case 7: Update Submission Status

**Endpoint:**
`PUT /submissions/{id}/status`

#### Expected Outcome

* Submission status updated successfully

#### Actual Outcome

* Status updated to `submitted`
* Reviewer metadata recorded

#### Analysis

The submission status update endpoint correctly modified submission state.

#### Result

✅ Pass

#### Evidence

* [Update Submission Status Response](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/update_submission_status_response.png)

---

### ✅ Test Case 8: Update Assignment

**Endpoint:**
`PUT /assignments/{id}`

#### Expected Outcome

* Assignment fields updated successfully

#### Actual Outcome

* Title, unit code, description, and due date updated

#### Analysis

The update endpoint functioned correctly, validating assignment modification functionality.

#### Result

✅ Pass

#### Evidence

* [Update Assignment Response](./screenshots/MVP_V2_InteractiveAPI_Assignment_Tests/update_assignment_response.png)

---

## 5. Summary

All required Assignment and Submission API endpoints were tested successfully using the Interactive API Testing page.
Both unauthorised and authorised scenarios behaved as expected, confirming correct security enforcement, data persistence, and workflow integrity.

This completes the test artifact requirements for the **Backend V2 Assignment task**.
