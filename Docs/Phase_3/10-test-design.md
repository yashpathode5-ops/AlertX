# Phase 3, Step 10: Test Design

Each case maps to a requirement. Mark Pass or Fail during the test phase.

| ID | Requirement | Test | Expected |
|---|---|---|---|
| T-01 | FR-01 | Log in with valid credentials | Success, correct role |
| T-02 | FR-01 | Log in with wrong password | Rejected |
| T-03 | FR-02 | Student calls `POST /alerts` | 403 |
| T-04 | NFR-01 | Call any endpoint without a token | 401 |
| T-05 | FR-03, FR-04 | Admin creates an alert with each severity | Stored and shown with correct styling |
| T-06 | FR-03 | Create alert with missing title or invalid severity | 400 with clear message |
| T-07 | FR-05, FR-07 | Alert for `lab-block`; student in `library` lists alerts | Alert not shown |
| T-08 | FR-07 | Same alert; student in `lab-block` lists alerts | Alert shown |
| T-09 | FR-08 | Student acknowledges | Stored once, button shows Acknowledged |
| T-10 | NFR-05 | Student acknowledges twice | Count increases only once |
| T-11 | FR-09 | Admin views stats after acknowledgements | Counts correct |
| T-12 | FR-10, FR-11 | Admin posts update | Timeline shows it, status Updated |
| T-13 | FR-12 | Admin resolves | Status Resolved, moves to history |
| T-14 | FR-12 | Student acknowledges a resolved alert | Rejected |
| T-15 | FR-14 | Create, update, resolve | Three audit entries |
| T-16 | FR-15, NFR-04 | Force SNS failure | Alert still stored, `notifyStatus` failed |
| T-17 | NFR-03 | Publish alert and watch student screen | Appears within about 10 seconds |
| T-18 | NFR-08, NFR-09 | Student view on a phone-sized screen | Readable, acknowledge in two taps |
| T-19 | FR-16 | Open emergency contacts | Contacts shown |
| T-20 | End to end | Run the full demo scenario three times | No errors |

## Done when
Every functional requirement has at least one test case.
