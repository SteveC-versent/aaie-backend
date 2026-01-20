## MVP Version 2 - Backend Server Interactive API Submission Tests

This document outlines the test cases and results for the T3‑2025 Backend Server Interactive API Submission (Version 2) endpoints.

Backend Interactive API Server Test URL: http://localhost:4000/

Pre-requisites:Copy of llm-pipeline Version 2 from model-lab repo `

### Test-cases

| ID | Title | Input | Expected Output | Status | Actual Output |
|----|--------|--------|--------|---------|-------|
| TC-001 | ParsePDF Util API for Submision Text Extraction | Submission in PDF format  | Extracted Submission text wrapped in JSON  | Passed | [View](#tc-001) |
| TC-002 | List Submissions | None  | Arrany of Submissions wrapped in JSON | Passed | [View](#tc-002) |
| TC-003 | View Submissions | SubmissionID  | Submission details wrapped in JSON | Passed | [View](#tc-003) |
| TC-004 |  View Submissions Pipeline Completion Status | SubmissionID  | Pipeline status wrapped in JSON | Passed | [View](#tc-004) |
| TC-005 | Update Submissions Status and Educator's Note | SubmissionID, Status, Educator's Note  | Submission status and Educator's note are updated correctly | Passed | [View](#tc-005) |
| TC-006 | Submit Submissions to Assignment (no Revision Chat log) | AssignmentID, StudentID, Student Name, Final Submission  | Submission completed with Pipeline status `success` | Passed | [View](#tc-006) |
| TC-007 | Re-run Grading and Feedback Evaluation | SubmissionID  | Evaluation is updated | Passed | [View](#tc-007) |
| TC-008 | Submit Submissions to Assignment (with Revision Chat log) | AssignmentID, StudentID, Student Name, Final Submission, Chat log  | Submission completed with Pipeline status `partial-success`  | Passed | [View](#tc-008) |
| TC-009 | Delete Submission | SubmissionID  | Submission is Deleted  | Passed | [View](#tc-009) |

### <a id="tc-001">TC-001 - ParsePDF Util API for Submision Text Extraction </a>

Test steps:
- Click `Choose File` button from section `Version 2 ParsePDF Util API`, form `PDF Pre-processing (Parse Submission PDF file without saving)` to upload test PDF file `\Test_Artifacts\test_data\MVP_V2_InteractiveAPI_Submission_Tests\MFA_final.pdf`
- Click `Parse PDF` button.

Screenshot of Outcome:

![Parsed PDF](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-001-ParsedPDF-Outcome.png)

### <a id="tc-002">TC-002 - List Submissions </a>
Test step:
- Click `List v2 Submssions` button from section `Version 2 Submission APIs`, form `List v2 Submissions`.

Screenshot of Outcome:

![Submission List 1](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-002-ListSub-1.png)
![Submission List 2](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-002-ListSub-2.png)

### <a id="tc-003">TC-003 - View Submissions </a>
Test step:
- Enter one valid submission id and click `Get v2 Submission` button from section `Version 2 Submission APIs`, form `Get v2 Submission`.

Screenshot of Outcome:

![Submission View](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-003-GetSub.png)

### <a id="tc-004">TC-004 - View Submissions Pipeline Completion Status</a>
Test step:
- Enter one valid submission id and click `Get v2 Status` button from section `Version 2 Submission APIs`, form `Get v2 Submission Status`.

Screenshot of Outcome:

![Submission Pipeline Status](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-004-GetSubPLStatus.png)

### <a id="tc-005">TC-005 - Update Submissions Status and Educator's Note</a>
Test steps:
- Enter one valid submission id, Status (e.g. `Reviewed`) and optionally Educator Notes from section `Version 2 Submission APIs`, form `Update v2 Submission Status`.
- Click `Update v2 Status` button. 

Screenshot of Outcome:

![Updated Submission Status 1](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-005-UpdateSubPLStatus-1.png)
![Updated Submission Status 2](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-005-UpdateSubPLStatus-2.png)

### <a id="tc-006">TC-006 - Submit Submissions to Assignment (no Revision Chat log)</a>
Test steps:
- Enter valid assignment id, student id, student name, final submission from section `Version 2 Submission APIs`, form `Submit v2 Text Submission to Assignment` using the data from `test_data\MVP_V2_InteractiveAPI_Submission_Tests\submission_sample.json` file. 
- Click `Submit v2 Submission` button. 

Screenshot of Outcome:

![Submitted Submission noRC 1](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-006-SubmitNoRc-1.png)
![Submitted Submission noRC 2](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-006-SubmitNoRc-2.png)
![Submitted Submission noRC 3](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-006-SubmitNoRc-3.png)

### <a id="tc-007">TC-007 - Re-run Grading and Feedback Evaluation</a>
Test step:
- Enter one valid submission id and click `Manually Re-run Evaluation` button from section `Version 2 Submission APIs`, form `Manually Re-run Evaluation for v2 Submission`.

Screenshot of Outcome:

![Re-run Evaluation](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-007-Re-runEval.png)

### <a id="tc-008">TC-008 - Submit Submissions to Assignment (with Revision Chat log)</a>
Test steps:
- Enter valid assignment id, student id, student name, final submission, chat log from section `Version 2 Submission APIs`, form `Submit v2 Text Submission to Assignment` using the data from `test_data\MVP_V2_InteractiveAPI_Submission_Tests\submission_sample.json` file. 
- Click `Submit v2 Submission` button.

Screenshot of Outcome:

![Submitted Submission withRC 1](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-008-SubmitWithRc-1.png)
![Submitted Submission withRC 2](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-008-SubmitWithRc-2.png)
![Submitted Submission withRC 3](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-008-SubmitWithRc-3.png)

### <a id="tc-009">TC-009 - Delete Submission</a> 
Test step:
- Enter one valid submission id and click `Delete v2 Submission` button from section `Version 2 Submission APIs`, form `Delete v2 Submission`.

Screenshot of Outcome:

![Delete Submission 1](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-009-DeleteSub-1.png)
![Delete Submission 2](.\screenshots\MVP_V2_InteractiveAPI_Submission_Tests\TC-009-DeleteSub-2.png)