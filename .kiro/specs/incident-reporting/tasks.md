# Implementation Plan: Incident Reporting

## Overview

Extend the existing AlertX application with an incident reporting workflow. All work is strictly additive — no existing tables are dropped, no existing files are deleted, and no existing routes, components, or behaviours are changed. Backend changes go in `/backend`; all frontend changes go in `/app` only.

## Tasks

- [ ] 1. Create the database migration module
  - [ ] 1.1 Create `backend/migration.py` with a `run_migrations(engine)` function that uses `PRAGMA table_info(alerts)` to check whether `source_report_id` already exists on the `alerts` table, then conditionally executes `ALTER TABLE alerts ADD COLUMN source_report_id VARCHAR` if it does not, and commits the transaction
    _Requirements: 8.1, 8.2, 8.3, 8.4_

- [ ] 2. Add the `IncidentReport` ORM model
  - [ ] 2.1 Create `backend/models/report.py` with `ReportStatus` constants, `TERMINAL_STATUSES`, `VALID_TRANSITIONS` dict, and the `IncidentReport` SQLAlchemy model class with all columns (`report_id`, `incident_type`, `zone`, `description`, `contact`, `status`, `admin_note`, `clarification_history` JSON, `published_alert_id`, `reviewed_by` FK, `submitted_by` FK, `created_at`, `updated_at`) and both User relationships
    _Requirements: 1.1, 3.1, 6.3, 8.5_
  - [ ] 2.2 Add `from models.report import IncidentReport, ReportStatus` to `backend/models/__init__.py` and add `IncidentReport` and `ReportStatus` to `__all__`
    _Requirements: 8.5_

- [ ] 3. Add Pydantic schemas for reports
  - [ ] 3.1 Create `backend/schemas/report.py` with `ReportCreate` (validate `incident_type` against `VALID_INCIDENT_TYPES`, `zone` against `VALID_ZONES`, `description` min 10 chars), `ReportStatusUpdate` (status + optional admin_note), `ClarificationResponse` (response text, min 1 char), `ReportListItem` (camelCase, includes submitter name and status), and `ReportResponse` (full camelCase response including `clarificationHistory`, `publishedAlertId`, submitter name, reviewer name)
    _Requirements: 1.2, 1.3, 1.4, 5.1, 5.2, 5.3_

- [ ] 4. Implement the report service
  - [ ] 4.1 Create `backend/services/report_service.py` with `create_report(db, payload, student)`: validate type and zone against config, persist report with `report_id = "r-" + uuid4().hex[:8]`, call `write_audit("submit_report")`, commit, return `ReportResponse`
    _Requirements: 1.1, 1.2, 1.3, 1.4, 7.1_
  - [ ] 4.2 Add `list_my_reports(db, student)` to report service: query `IncidentReport` filtered by `submitted_by == student.id`, ordered by `created_at` descending
    _Requirements: 2.1_
  - [ ] 4.3 Add `list_all_reports(db, status_filter)` to report service: query all reports, apply optional status filter, order by `created_at` descending
    _Requirements: 4.1, 4.2_
  - [ ] 4.4 Add `get_report(db, report_id, current_user)` to report service: fetch report by `report_id`; if current user is admin allow access; if student check `report.submitted_by == current_user.id` and raise HTTP 403 if not; raise HTTP 404 if report does not exist
    _Requirements: 2.2, 4.3_
  - [ ] 4.5 Add `update_report_status(db, report_id, payload, admin)` to report service: look up report, check that the requested transition exists in `VALID_TRANSITIONS[current_status]` (HTTP 409 if not), set `status`, `admin_note`, `reviewed_by`, `updated_at`, call `write_audit` with the matching action key (`verify_report`, `reject_report`, `request_clarification`), commit, return updated `ReportResponse`
    _Requirements: 5.1, 5.2, 5.3, 5.4, 7.2, 7.3, 7.4_
  - [ ] 4.6 Add `submit_clarification(db, report_id, student, response_text)` to report service: enforce ownership (HTTP 403) and `status == clarification_requested` (HTTP 409 otherwise), append `{question, response, timestamp}` entry to `clarification_history`, set `status = submitted`, `updated_at`, call `write_audit("submit_clarification")`, commit, return updated `ReportResponse`
    _Requirements: 3.1, 3.2, 3.3, 7.5_
  - [ ] 4.7 Add `publish_as_alert(db, report_id, payload, admin)` to report service: enforce `status == verified` (HTTP 409 otherwise, covering rejected and other non-verified statuses per requirements 6.5 and 6.6); if `report.published_alert_id` is not null, fetch and return the existing alert (idempotent, requirement 6.4); otherwise call `alert_service.create_alert` with the supplied or defaulted payload, stamp `report.published_alert_id = new_alert.alert_id`, call `write_audit("publish_report_as_alert", detail={"report_id": ..., "alert_id": ...})`, commit, return `AlertResponse`
    _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 7.6_

- [ ] 5. Implement the reports router and register it
  - [ ] 5.1 Create `backend/routers/reports.py` with seven endpoints in order: `POST /reports` (require_student), `GET /reports/mine` (require_student), `GET /reports` (require_admin), `GET /reports/{report_id}` (get_current_user), `PATCH /reports/{report_id}` (require_admin), `POST /reports/{report_id}/clarify` (require_student), `POST /reports/{report_id}/publish-alert` (require_admin); note that `/reports/mine` must appear before `/reports/{report_id}` in the file
    _Requirements: 1.5, 1.6, 2.1, 2.2, 3.2, 4.1, 4.3, 5.4, 5.5, 6.5_
  - [ ] 5.2 Import the reports router in `backend/routers/__init__.py` (or directly in `main.py`) and register it with `app.include_router(reports.router)`; also call `run_migrations(engine)` from `backend/migration.py` inside the lifespan startup block in `main.py`, before `create_all_tables()`
    _Requirements: 8.1, 8.5_

- [ ] 6. Extend the frontend API client
  - [ ] 6.1 Add `IncidentReport`, `ReportCreatePayload`, `ReportStatusUpdatePayload`, and `PublishReportPayload` TypeScript interfaces to `app/src/api.ts`
    _Requirements: 1.8, 2.4_
  - [ ] 6.2 Add `submitReport`, `getMyReports`, `getAllReports`, `getReport`, `updateReportStatus`, `submitClarification`, and `publishReportAsAlert` functions to `app/src/api.ts`, each calling the existing `req<T>()` helper with correct HTTP method and path; add `USE_MOCK` guard returning empty/stub data to each function
    _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1, 6.1_

- [ ] 7. Add the `ReportStatusBadge` component
  - [ ] 7.1 Create `app/src/components/ReportStatusBadge.tsx` with a `Record<string, string>` colour map for `submitted` (blue), `clarification_requested` (amber), `verified` (green), `rejected` (red), following the identical structure of the existing `SeverityBadge.tsx`
    _Requirements: 2.4, 4.5, 9.1, 9.2_

- [ ] 8. Build the student incident report form
  - [ ] 8.1 Create `app/src/pages/student/ReportIncidentPage.tsx` with a controlled form containing: incident type `<select>` using the same `VALID_INCIDENT_TYPES` list as the backend config, zone `<select>` using the same `VALID_ZONES` list, description `<textarea>` with client-side 10-char minimum, optional contact `<input>`, submit button with loading state, inline error display on failure, and an `onSuccess()` callback prop called on successful submission; apply mobile-first card and input styles matching `AlertListPage` and `AlertDetailPage`
    _Requirements: 1.7, 1.8, 1.9, 1.10, 9.1, 9.4_

- [ ] 9. Build the student "My Reports" page
  - [ ] 9.1 Create `app/src/pages/student/MyReportsPage.tsx` that calls `getMyReports()` on mount; renders each report as a card showing incident type, zone, formatted timestamp, `ReportStatusBadge`, and admin note when present; when `status === "clarification_requested"` shows the question from `clarificationHistory` prominently and provides a text input and submit button that call `submitClarification` via an `onClarify` handler prop; implements loading, empty, and error-with-retry states using the same layout patterns as `AlertListPage`
    _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7, 3.4, 3.5, 9.1_

- [ ] 10. Build the admin reports list page
  - [ ] 10.1 Create `app/src/pages/admin/ReportsListPage.tsx` with status filter tabs (All / Submitted / Clarification / Verified / Rejected) using the same tab-bar pattern as `ActiveIncidentsPage`; report cards show incident type, zone, reporter name, formatted timestamp, and `ReportStatusBadge`; row click calls `onSelectReport(reportId)` prop; empty state for each filter tab; reuses the existing admin dark-header and white-card layout
    _Requirements: 4.4, 4.5, 4.6, 4.7, 9.2_

- [ ] 11. Build the admin report detail page
  - [ ] 11.1 Create `app/src/pages/admin/ReportDetailPage.tsx` that fetches `getReport(id)` on mount and polls every 5 s; displays full report details including description, contact, and a clarification history timeline; shows action buttons Verify, Reject, and Request Clarification only when `status !== "rejected"`; enforces client-side that Reject and Request Clarification require a non-empty note before submit via their `onAction` handler props; shows "Publish as Alert" button only when `status === "verified"` and `publishedAlertId === null`; inline action error display; calls `onPublish(report)` to hand off to the existing `CreateAlertPage` flow
    _Requirements: 5.6, 5.7, 5.8, 6.7, 6.8, 9.2_

- [ ] 12. Wire the student shell
  - [ ] 12.1 Extend `StudentShell` in `app/src/App.tsx` to add screen states `"report"` and `"my-reports"`, a `handleSubmitReport` function that calls `submitReport` and navigates back to `"list"` on success, and a `handleClarify` function that calls `submitClarification` and re-fetches the my-reports list; add `onReport` and `onMyReports` to the props passed to `AlertListPage`
    _Requirements: 1.9, 1.10, 3.5, 9.3_
  - [ ] 12.2 Add "Report Incident" and "My Reports" buttons to `app/src/pages/student/AlertListPage.tsx` in the bottom action area alongside the existing "Emergency Contacts" button, using the same floating-button style
    _Requirements: 1.7, 2.3, 9.1_

- [ ] 13. Wire the admin shell
  - [ ] 13.1 Extend `AdminShell` in `app/src/App.tsx` to add screen states `"reports"` and `"report-detail"`, `selectedReportId` state, `handleUpdateReportStatus` and `handlePublishReport` action handlers, and a `fetchReports` polling loop using the existing 5-second interval and `visibilitychange` pattern when `screen === "reports"`; add `onReports` to the props passed to `ActiveIncidentsPage`
    _Requirements: 4.6, 5.8, 6.9, 9.3_
  - [ ] 13.2 Add an "Incident Reports" link to the navigation in `app/src/pages/admin/ActiveIncidentsPage.tsx` header alongside the existing "Audit Log" button, using the same `text-slate-300 hover:text-white text-sm` style
    _Requirements: 4.4, 9.2_

- [ ] 14. Verify integration end-to-end
  - [ ] 14.1 Start the backend and confirm that `incident_reports` table is created and the `source_report_id` column is present on `alerts` without errors; re-start to confirm idempotent migration does not fail
    _Requirements: 8.1, 8.2, 8.5_
  - [ ] 14.2 Submit a report as a student and confirm it appears in the admin reports list with status `submitted`; confirm audit log entry `submit_report` is recorded
    _Requirements: 1.1, 4.1, 7.1_
  - [ ] 14.3 Request clarification as admin, confirm student sees the question and can respond, confirm report returns to `submitted` status; confirm audit entries `request_clarification` and `submit_clarification` are recorded
    _Requirements: 3.1, 3.4, 3.5, 7.4, 7.5_
  - [ ] 14.4 Verify a report as admin, confirm "Publish as Alert" button appears; publish to create a new alert; confirm the alert appears in the existing active incidents list; call publish endpoint a second time and confirm no duplicate alert is created
    _Requirements: 6.1, 6.4, 6.9, 7.6_
  - [ ] 14.5 Confirm all existing pages — student alert list, alert detail, acknowledgement, admin active incidents, audit log — continue to function without regression
    _Requirements: 9.3, 9.5_

## Notes

- The `source_report_id` column migration is safe on SQLite: `ALTER TABLE ... ADD COLUMN` with no `NOT NULL` constraint sets existing rows to NULL and never touches existing data.
- Route order in `reports.py` is critical: `GET /reports/mine` must be declared before `GET /reports/{report_id}` or FastAPI will match the string `"mine"` as a path parameter.
- Do not reset, drop, or modify the existing `alertx.db` database file.
- Do not modify the `/admin` or `/student` standalone apps.
- Do not install new npm packages or new Python packages.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7"] },
    { "id": 4, "tasks": ["5.1", "5.2"] },
    { "id": 5, "tasks": ["6.1", "6.2", "7.1"] },
    { "id": 6, "tasks": ["8.1", "9.1", "10.1", "11.1"] },
    { "id": 7, "tasks": ["12.1", "12.2", "13.1", "13.2"] },
    { "id": 8, "tasks": ["14.1", "14.2", "14.3", "14.4", "14.5"] }
  ]
}
```
