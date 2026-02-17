# Testing v2 Assignment APIs (PUT/DELETE)

## Overview

This document covers testing for the v2 assignment PUT and DELETE endpoints:

- **PUT /api/v2/assignments/:id**
  - Partial update of assignment fields (title, unit_code, due_at, description, domain, rubric, metadata)
  - RBAC: Only owner or admin can update
  - Rubric versioning: Increments `rubric_version` and saves `rubric_snapshot` when rubric changes
  - Returns 200 with updated assignment

- **DELETE /api/v2/assignments/:id**
  - Hard delete of assignment
  - RBAC: Only owner or admin can delete
  - Blocked if submissions exist (returns 409)
  - Returns 204 No Content on success

## Run Checks

```bash
cd backend
npm install
npm run test          # Run unit tests
npm run lint          # ESLint
npm run type-check    # TypeScript compiler
```

All checks must pass before committing.

## Where the Tests Are

- **Test configuration**: `vitest.config.ts`
- **Test file**: `src/tests/controllers/v2/assignments-controller.test.ts`
  - 7 unit tests covering updateAssignment and deleteAssignment
  - Mock Mongoose models (no DB required)
  - Tests: 200 success, 403 forbidden, 404 not found, 409 conflict

## Manual Testing (Interactive Testing Page)

1. **Start server**:
   ```bash
   npm run dev
   ```
   Server starts at http://localhost:4000

2. **Open browser**: Navigate to http://localhost:4000

3. **Login** (Authentication APIs section):
   - Enter email/password
   - Click "Login"
   - Token automatically saved to localStorage key `AAIE_TOKEN`
   - Token also saved to `window.AAIE_TOKEN`

4. **Create assignment** (if needed):
   - Use "Create Assignment" form to get an assignment ID
   - Copy the `_id` from the response

5. **Test PUT** (Assignment APIs v2 section):
   - Enter assignment ID
   - Fill in fields to update (leave blank to skip)
   - Click "Update Assignment V2"
   - **Expected responses**:
     - `200` - Success (if you own the assignment or are admin)
     - `403` - Forbidden (if you don't own it and aren't admin)
     - `404` - Assignment not found
     - `422` - Validation error (invalid data)

6. **Test DELETE** (Assignment APIs v2 section):
   - Enter assignment ID
   - Click "Delete Assignment V2"
   - **Expected responses**:
     - `204` - Success (deleted, no submissions)
     - `403` - Forbidden (not owner/admin)
     - `404` - Assignment not found
     - `409` - Conflict (has submissions, can't delete)

## Notes/Troubleshooting

- **401 Unauthorized**: Re-login via Authentication APIs. Confirm `AAIE_TOKEN` exists in localStorage (open browser DevTools → Application → Local Storage).

- **Token not persisting**: The login function saves token to both `localStorage.setItem('AAIE_TOKEN', token)` and `window.AAIE_TOKEN`. Check browser console for errors.

- **Interactive page location**: Forms are in `src/server.ts` under "Assignment APIs v2" section.

- **API endpoints**: Interactive page calls:
  - `PUT /api/v2/assignments/:id`
  - `DELETE /api/v2/assignments/:id`

- **Response format**: The interactive page displays HTTP status code + JSON body in the output `<pre>` element.

- **Rubric versioning**: To test rubric snapshot, update the `rubric` field in PUT request. Check that `rubric_version` increments and `rubric_snapshot` is saved.

- **Testing delete with submissions**: Create a submission for the assignment first, then try to delete. Should get 409 Conflict.
