# Requirements Document

## Introduction

AlertX is a campus emergency alert system. Currently, emergency alerts can only be created directly by admins. This feature adds an incident reporting workflow: students can submit incident reports, admins can review and triage those reports, and admins can publish verified reports as official alerts. The existing alert, acknowledgement, audit, and rules-engine flows are preserved without modification.

Responder accounts are out of scope. The workflow is limited to two existing roles: `admin` and `student`.

## Glossary

| Term | Definition |
|---|---|
| **AlertX** | The campus emergency alert and incident management system |
| **Admin** | A user with the `admin` role, as stored in the database |
| **Student** | A user with the `student` role, as stored in the database |
| **Incident Report** | A record submitted by a Student describing a potential campus emergency they have observed |
| **Report Status** | The lifecycle state of an Incident Report: `submitted`, `clarification_requested`, `verified`, `rejected` |
| **Terminal Status** | A Report Status from which no further transitions are possible: `rejected` |
| **Published** | An Incident Report from which an Official Alert has been created; tracked by a non-null `published_alert_id` field, not a separate status value |
| **Official Alert** | An Alert record created through the existing alert creation flow, optionally linked to a verified Incident Report |
| **Zone** | A campus location identifier (e.g. `lab-block`, `campus-wide`) already used by the alert system |
| **Incident Type** | A category matching the existing `IncidentType` enum: `fire`, `medical`, `security`, `weather`, `evacuation`, `infrastructure` |
| **Student Shell** | The React component in `/app` that renders the student-facing UI |
| **Admin Shell** | The React component in `/app` that renders the admin-facing UI |
| **Backend** | The FastAPI + SQLite application in `/backend` |
| **API Client** | The `api.ts` file in `/app/src` |
| **Migration** | An explicit, idempotent SQL `ALTER TABLE` statement executed once at startup to add new columns to existing tables |

## Requirements

### Requirement 1: Incident Report Submission (Student)

**User Story:** As a student, I want to submit an incident report when I observe a campus emergency so that administrators can be alerted and take action.

#### Acceptance Criteria

1.1 WHEN a Student submits an incident report, THE AlertX Backend SHALL create a new Incident Report record with status `submitted`, recording the incident type, zone, description, reporter identity, and submission timestamp.

1.2 THE AlertX Backend SHALL validate that incident type is one of the values in the existing `IncidentType` enum before persisting a new Incident Report.

1.3 THE AlertX Backend SHALL validate that description is at least 10 characters before persisting a new Incident Report.

1.4 THE AlertX Backend SHALL validate that zone is a non-empty string before persisting a new Incident Report.

1.5 IF a user submits an incident report without a valid authentication token, THEN THE AlertX Backend SHALL return HTTP 401.

1.6 IF a user with the `admin` role submits an incident report, THEN THE AlertX Backend SHALL return HTTP 403.

1.7 THE Student Shell SHALL provide a "Report Incident" entry point accessible from the existing student alert list page.

1.8 THE Student Shell SHALL display a report form with fields for incident type (select from valid types), zone (select from valid zones), description (textarea), and an optional contact number field.

1.9 WHEN a Student successfully submits the report form, THE Student Shell SHALL display a success confirmation and return the student to their alert list.

1.10 IF the Backend returns a validation error on report submission, THEN THE Student Shell SHALL display the error message inline on the form without navigating away.

---

### Requirement 2: My Reports (Student)

**User Story:** As a student, I want to see the reports I have previously submitted and their current status so that I know whether my report is being actioned.

#### Acceptance Criteria

2.1 WHEN a Student requests their own reports, THE AlertX Backend SHALL return only the Incident Reports whose `submitted_by` matches that Student's user ID, ordered by submission timestamp descending.

2.2 IF a Student requests another student's report by ID, THEN THE AlertX Backend SHALL return HTTP 403.

2.3 THE Student Shell SHALL provide a "My Reports" section within the student navigation where the student can see their submitted reports.

2.4 THE Student Shell SHALL display each report with its incident type, zone, submission timestamp, current status, and any admin note attached to the report.

2.5 WHEN a Student views the My Reports page and no reports exist, THE Student Shell SHALL display an appropriate empty state message.

2.6 WHILE loading reports from the Backend, THE Student Shell SHALL display a loading indicator.

2.7 IF the Backend returns an error when fetching reports, THEN THE Student Shell SHALL display an error message with a retry option.

---

### Requirement 3: Student Clarification Response

**User Story:** As a student, I want to respond to an admin's clarification request so that I can provide additional information about my report.

#### Acceptance Criteria

3.1 WHEN an Admin has set a report status to `clarification_requested`, THE AlertX Backend SHALL allow the submitting Student to submit a clarification response that transitions the report back to `submitted` and appends the response to the report's clarification history.

3.2 IF a non-submitting user attempts to submit a clarification response on a report, THEN THE AlertX Backend SHALL return HTTP 403.

3.3 IF a Student attempts to submit a clarification response on a report that is not in `clarification_requested` status, THEN THE AlertX Backend SHALL return HTTP 409.

3.4 THE Student Shell SHALL display the admin's clarification question prominently when a report is in `clarification_requested` status.

3.5 THE Student Shell SHALL provide a text input and submit button for the student to respond to a clarification request from the My Reports page.

---

### Requirement 4: Incident Report Management (Admin)

**User Story:** As an admin, I want to see all incoming incident reports so that I can decide how to respond to each one.

#### Acceptance Criteria

4.1 WHEN an Admin requests incident reports, THE AlertX Backend SHALL return all Incident Reports from all students, ordered by submission timestamp descending.

4.2 THE AlertX Backend SHALL support optional filtering of incident reports by status via a query parameter.

4.3 IF a Student attempts to call the all-reports endpoint, THEN THE AlertX Backend SHALL return HTTP 403.

4.4 THE Admin Shell SHALL add an "Incident Reports" navigation item to the existing admin header alongside the existing "Audit Log" link.

4.5 THE Admin Shell SHALL display incoming reports in a list showing incident type, zone, reporter name, submission timestamp, and current status badge.

4.6 WHEN the Admin Shell loads the reports page, THE Admin Shell SHALL poll the Backend for updated reports at the same 5-second interval used by the existing alert list.

4.7 WHEN the reports list is empty for the selected filter, THE Admin Shell SHALL display an appropriate empty state.

---

### Requirement 5: Report Review Actions (Admin)

**User Story:** As an admin, I want to verify, reject, or request clarification on a report so that I can triage incoming reports accurately.

#### Acceptance Criteria

5.1 WHEN an Admin transitions a report to `verified`, THE AlertX Backend SHALL update its status and record the admin's user ID and an optional note.

5.2 WHEN an Admin transitions a report to `rejected`, THE AlertX Backend SHALL update its status and record the admin's user ID and a required rejection reason in the note field.

5.3 WHEN an Admin transitions a report to `clarification_requested`, THE AlertX Backend SHALL update its status and record the admin's user ID and a required clarification question in the note field.

5.4 IF an Admin attempts a status transition on a report that is in `rejected` status, THEN THE AlertX Backend SHALL return HTTP 409 and refuse the transition.

5.5 IF a non-Admin user attempts to call a report status-update endpoint, THEN THE AlertX Backend SHALL return HTTP 403.

5.6 THE Admin Shell incident report detail view SHALL present action buttons for Verify, Reject, and Request Clarification only when the report is not in `rejected` status.

5.7 THE Admin Shell SHALL require the admin to enter a note when rejecting or requesting clarification before the action can be submitted.

5.8 WHEN a report status transition succeeds, THE Admin Shell SHALL immediately reflect the new status and note without requiring a manual refresh.

---

### Requirement 6: Publish Report as Official Alert (Admin)

**User Story:** As an admin, I want to convert a verified incident report into an official alert so that the campus community is notified through the standard alert channel.

#### Acceptance Criteria

6.1 WHEN an Admin publishes a verified Incident Report as an Official Alert, THE AlertX Backend SHALL create a new Alert record using the existing alert creation flow, including rules engine evaluation, notification dispatch, and audit log entry.

6.2 THE AlertX Backend SHALL allow the Admin to supply a custom title, message, instructions, severity, incident type, and zones when publishing from a report; any field not supplied SHALL default to a value derived from the report.

6.3 WHEN an Incident Report is published as an Official Alert, THE AlertX Backend SHALL record the resulting Alert's `alert_id` on the Incident Report in a `published_alert_id` field.

6.4 IF an Admin calls the publish endpoint on the same Incident Report a second time, THE AlertX Backend SHALL return the previously created Alert without creating a duplicate.

6.5 IF an Admin attempts to publish an Incident Report that is not in `verified` status, THEN THE AlertX Backend SHALL return HTTP 409.

6.6 IF an Admin attempts to publish an Incident Report that is in `rejected` status, THEN THE AlertX Backend SHALL return HTTP 409.

6.7 THE Admin Shell SHALL show a "Publish as Alert" button only on report detail views where the report status is `verified` and `published_alert_id` is null.

6.8 WHEN the Admin clicks "Publish as Alert", THE Admin Shell SHALL open a pre-filled alert creation form populated with values from the report, allowing the admin to review and edit all fields before publishing.

6.9 WHEN publishing succeeds, THE Admin Shell SHALL navigate to the newly created alert's detail page within the existing incident management flow.

---

### Requirement 7: Audit Trail

**User Story:** As an admin, I want all report actions to appear in the audit log so that there is a complete record of decisions made.

#### Acceptance Criteria

7.1 WHEN a Student submits an Incident Report, THE AlertX Backend SHALL write an audit log entry with action `submit_report` referencing the report ID.

7.2 WHEN an Admin changes a report status to `verified`, THE AlertX Backend SHALL write an audit log entry with action `verify_report` referencing the report ID.

7.3 WHEN an Admin changes a report status to `rejected`, THE AlertX Backend SHALL write an audit log entry with action `reject_report` referencing the report ID.

7.4 WHEN an Admin changes a report status to `clarification_requested`, THE AlertX Backend SHALL write an audit log entry with action `request_clarification` referencing the report ID.

7.5 WHEN a Student submits a clarification response, THE AlertX Backend SHALL write an audit log entry with action `submit_clarification` referencing the report ID.

7.6 WHEN an Admin publishes a report as an Official Alert, THE AlertX Backend SHALL write an audit log entry with action `publish_report_as_alert` referencing both the report ID and the resulting alert ID.

---

### Requirement 8: Database Migration

**User Story:** As a system operator, I want schema changes to be applied safely at startup so that the existing database is never lost or corrupted.

#### Acceptance Criteria

8.1 THE AlertX Backend SHALL apply the `source_report_id` column addition to the existing `alerts` table using an explicit `ALTER TABLE` statement executed at startup, not via `create_all()`.

8.2 WHEN the migration runs and the `source_report_id` column already exists on the `alerts` table, THE AlertX Backend SHALL skip the `ALTER TABLE` statement without raising an error.

8.3 THE AlertX Backend migration SHALL never drop, truncate, or recreate any existing table.

8.4 THE AlertX Backend migration SHALL preserve all existing rows in the `alerts` table; existing rows SHALL have `source_report_id` set to NULL after the migration.

8.5 WHEN the `incident_reports` table does not yet exist, THE AlertX Backend SHALL create it via `create_all()` as part of normal startup.

---

### Requirement 9: Design Preservation

**User Story:** As a user, I want the new reporting screens to look and behave consistently with the existing AlertX UI so that the application feels coherent.

#### Acceptance Criteria

9.1 THE Student Shell SHALL apply the existing mobile-first card and typography styles from the alert list to new incident report screens.

9.2 THE Admin Shell SHALL apply the existing dark header, card grid, and tab-bar patterns from the active incidents page to new report management screens.

9.3 THE AlertX application SHALL preserve all existing pages, navigation paths, polling behaviour, and API calls without modification.

9.4 WHERE new form controls are required, THE AlertX application SHALL reuse the Tailwind utility classes and input patterns already present in `CreateAlertPage.tsx`.

9.5 THE AlertX Backend SHALL preserve all existing routes, services, and behaviours for alerts, acknowledgements, audit, rules, notifications, and authentication.

9.6 THE frontend changes SHALL be applied only to the unified `/app` application; the separate `/admin` and `/student` applications SHALL NOT be modified.
