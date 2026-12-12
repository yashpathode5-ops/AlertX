# Design Document — Incident Reporting

## Overview

This feature adds an incident reporting workflow to AlertX without changing any existing functionality. Students submit reports; admins triage them and optionally publish verified reports as official alerts through the existing alert creation pipeline.

**Key decisions:**

- A new `IncidentReport` table is added to the existing SQLite database via a new SQLAlchemy model, created by `create_all()` on first startup.
- The existing `alerts` table gets one new nullable column (`source_report_id`) that **cannot** be added by `create_all()` because the table already exists. This is applied via an explicit, idempotent `ALTER TABLE` migration run at startup before any request is handled.
- A new router `/reports` is registered in `main.py`.
- Audit log entries reuse the existing `write_audit` helper with new action keys.
- Report lifecycle uses four statuses (`submitted`, `clarification_requested`, `verified`, `rejected`) plus a `published_alert_id` field for idempotent publishing, rather than a `published` status value. This separates verification from publication cleanly.
- All frontend changes go into `/app` only. The `/admin` and `/student` standalone apps are untouched.
- No new npm packages are introduced; all UI uses existing Tailwind classes and existing component patterns.

---

## Architecture

```mermaid
flowchart TD
    subgraph Student Shell /app
        SL[AlertListPage] -->|onReport| RF[ReportIncidentPage]
        SL -->|onMyReports| MR[MyReportsPage]
        MR -->|onClarify| MR
    end

    subgraph Admin Shell /app
        AI[ActiveIncidentsPage] -->|onReports| RL[ReportsListPage]
        RL -->|onSelectReport| RD[ReportDetailPage]
        RD -->|onPublish| CA[CreateAlertPage prefilled]
    end

    subgraph Backend
        direction TB
        M[migration.py\nALTER TABLE alerts\nADD source_report_id]
        P1[POST /reports]
        P2[GET /reports/mine]
        P3[GET /reports]
        P4[GET /reports/report_id]
        P5[PATCH /reports/report_id]
        P6[POST /reports/report_id/clarify]
        P7[POST /reports/report_id/publish-alert]
    end

    RF --> P1
    MR --> P2
    MR --> P6
    RL --> P3
    RD --> P4
    RD --> P5
    CA --> P7
```

---

## Components and Interfaces

### Backend Components

| Component | File | Role |
|---|---|---|
| `run_migrations` | `backend/migration.py` | Idempotent `ALTER TABLE` for `alerts.source_report_id` |
| `IncidentReport` ORM model | `backend/models/report.py` | Table definition + relationships to `User` |
| `report` schemas | `backend/schemas/report.py` | Pydantic request/response models |
| `report_service` | `backend/services/report_service.py` | All report business logic |
| `reports` router | `backend/routers/reports.py` | Seven HTTP endpoints |
| `models/__init__.py` | `backend/models/__init__.py` | Add `IncidentReport` import |
| `routers/__init__.py` | `backend/routers/__init__.py` | Add `reports` import |
| `main.py` | `backend/main.py` | Call `run_migrations()` at startup; include reports router |

### Frontend Components

| Component | File | Role |
|---|---|---|
| `ReportStatusBadge` | `app/src/components/ReportStatusBadge.tsx` | Status → colour badge |
| `ReportIncidentPage` | `app/src/pages/student/ReportIncidentPage.tsx` | Student submission form |
| `MyReportsPage` | `app/src/pages/student/MyReportsPage.tsx` | Student's submitted reports + clarification reply |
| `ReportsListPage` | `app/src/pages/admin/ReportsListPage.tsx` | Admin report triage list with status filter tabs |
| `ReportDetailPage` | `app/src/pages/admin/ReportDetailPage.tsx` | Admin report detail + action buttons |
| `api.ts` extensions | `app/src/api.ts` | Six new typed API functions and four new TypeScript interfaces |
| `App.tsx` extensions | `app/src/App.tsx` | New screen states and action handlers wired into both shells |

---

## Data Models

### `incident_reports` table (new)

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INTEGER | PK, autoincrement | |
| `report_id` | VARCHAR | UNIQUE, NOT NULL, indexed | `"r-" + uuid4().hex[:8]` |
| `incident_type` | ENUM | NOT NULL | Reuses `IncidentType` choices |
| `zone` | VARCHAR | NOT NULL | Validated against `VALID_ZONES` |
| `description` | TEXT | NOT NULL | Min 10 chars, schema-validated |
| `contact` | VARCHAR | nullable | Optional reporter contact number |
| `status` | ENUM | NOT NULL, default `submitted` | `submitted`, `clarification_requested`, `verified`, `rejected` |
| `admin_note` | TEXT | nullable | Reject reason / clarification question / verify note |
| `clarification_history` | JSON | NOT NULL, default `[]` | List of `{question, response, timestamp}` entries |
| `published_alert_id` | VARCHAR | nullable | Set to alert's `alert_id` after publish; non-null = already published |
| `reviewed_by` | INTEGER | FK → users.id, nullable | Admin who last acted on the report |
| `submitted_by` | INTEGER | FK → users.id, NOT NULL | Student who submitted the report |
| `created_at` | DATETIME | NOT NULL | |
| `updated_at` | DATETIME | NOT NULL | Updated on every status change |

### `alerts` table modification (existing)

One nullable column is added via `ALTER TABLE` migration:

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `source_report_id` | VARCHAR | nullable | `report_id` of the originating `IncidentReport`; NULL for all existing rows and directly-created alerts |

---

## Backend: Migration

**File:** `backend/migration.py`

```python
def run_migrations(engine) -> None:
    """
    Apply schema changes to existing tables that create_all() cannot handle.
    Each migration checks whether the column already exists before running ALTER TABLE,
    making every step safe to run on every startup.
    """
    with engine.connect() as conn:
        # --- alerts.source_report_id ---
        cols = [row[1] for row in conn.execute(text("PRAGMA table_info(alerts)"))]
        if "source_report_id" not in cols:
            conn.execute(text("ALTER TABLE alerts ADD COLUMN source_report_id VARCHAR"))
            conn.commit()
```

This function is called in `main.py`'s lifespan handler, before `create_all_tables()`, so it only runs against the already-existing `alerts` table. The new `incident_reports` table is created by `create_all()` on the same startup.

---

## Backend: `IncidentReport` Model

**File:** `backend/models/report.py`

```python
class ReportStatus:
    SUBMITTED               = "submitted"
    CLARIFICATION_REQUESTED = "clarification_requested"
    VERIFIED                = "verified"
    REJECTED                = "rejected"
    choices = ("submitted", "clarification_requested", "verified", "rejected")

TERMINAL_STATUSES = {"rejected"}   # verified is not terminal: it still accepts publish

VALID_TRANSITIONS: dict[str, set[str]] = {
    "submitted":               {"verified", "rejected", "clarification_requested"},
    "clarification_requested": {"submitted"},   # student responds → back to submitted
    "verified":                set(),           # no further status transitions
    "rejected":                set(),           # terminal
}
```

---

## Backend: Report Service Logic

**File:** `backend/services/report_service.py`

| Function | Key behaviour |
|---|---|
| `create_report(db, payload, student)` | Validate type/zone/description; persist; `write_audit("submit_report")`; return `ReportResponse` |
| `list_my_reports(db, student)` | Filter by `submitted_by == student.id`; order by `created_at desc` |
| `list_all_reports(db, status_filter)` | Admin only: all reports; optional `?status=` filter; order by `created_at desc` |
| `get_report(db, report_id, current_user)` | Admin: always allowed. Student: only if `report.submitted_by == current_user.id`, else HTTP 403 |
| `update_report_status(db, report_id, payload, admin)` | Enforce `VALID_TRANSITIONS`; HTTP 409 on invalid transition; set `admin_note`, `reviewed_by`, `updated_at`; `write_audit` with matching action key |
| `submit_clarification(db, report_id, student, response_text)` | Student-only; enforce `status == clarification_requested` (HTTP 409 otherwise); append to `clarification_history`; set `status = submitted`; `write_audit("submit_clarification")` |
| `publish_as_alert(db, report_id, payload, admin)` | Enforce `status == verified` (HTTP 409 otherwise); if `published_alert_id` is not null, fetch and return existing alert (idempotent); else call `alert_service.create_alert`, stamp `published_alert_id`, `write_audit("publish_report_as_alert")` |

### Idempotent Publish

```python
if report.published_alert_id:
    # Already published — return existing alert, no duplicate created
    existing = db.query(Alert).filter(Alert.alert_id == report.published_alert_id).first()
    return _alert_to_response(existing, db)
```

---

## Backend: Router Endpoints

**File:** `backend/routers/reports.py`

| Method | Path | Auth guard | Description |
|---|---|---|---|
| `POST` | `/reports` | `require_student` | Submit new report |
| `GET` | `/reports/mine` | `require_student` | Fetch own reports |
| `GET` | `/reports` | `require_admin` | Fetch all reports; optional `?status=` |
| `GET` | `/reports/{report_id}` | `get_current_user` | Fetch one report (service enforces ownership) |
| `PATCH` | `/reports/{report_id}` | `require_admin` | Transition status + set note |
| `POST` | `/reports/{report_id}/clarify` | `require_student` | Submit clarification response |
| `POST` | `/reports/{report_id}/publish-alert` | `require_admin` | Convert verified report to alert (idempotent) |

Route order matters: `/reports/mine` must be declared **before** `/reports/{report_id}` so FastAPI does not treat `"mine"` as a path parameter.

---

## Frontend: API Client Extensions

**File:** `app/src/api.ts`

New interfaces:

```typescript
export interface IncidentReport {
  reportId: string;
  incidentType: string;
  zone: string;
  description: string;
  contact: string | null;
  status: "submitted" | "clarification_requested" | "verified" | "rejected";
  adminNote: string | null;
  clarificationHistory: { question: string; response: string | null; timestamp: string }[];
  publishedAlertId: string | null;
  submitterName: string;
  reviewerName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportCreatePayload {
  incident_type: string;
  zone: string;
  description: string;
  contact?: string;
}

export interface ReportStatusUpdatePayload {
  status: string;
  admin_note?: string;
}

export interface PublishReportPayload extends AlertCreatePayload {}
```

New functions (all call existing `req<T>()` and honour `USE_MOCK`):

```typescript
submitReport(payload: ReportCreatePayload): Promise<IncidentReport>
getMyReports(): Promise<IncidentReport[]>
getAllReports(status?: string): Promise<IncidentReport[]>
getReport(reportId: string): Promise<IncidentReport>
updateReportStatus(reportId: string, payload: ReportStatusUpdatePayload): Promise<IncidentReport>
submitClarification(reportId: string, response: string): Promise<IncidentReport>
publishReportAsAlert(reportId: string, payload: PublishReportPayload): Promise<Alert>
```

---

## Frontend: New Pages and Components

### `ReportStatusBadge`

Follows the same `Record<string, string>` colour-map pattern as `SeverityBadge` and `StatusBadge`:

| Status | Colour |
|---|---|
| `submitted` | blue |
| `clarification_requested` | yellow/amber |
| `verified` | green |
| `rejected` | red |

### `ReportIncidentPage` (student)

- Controlled form: incident type `<select>` using `VALID_INCIDENT_TYPES`, zone `<select>` using `VALID_ZONES`, description `<textarea>` with 10-char minimum enforced client-side, optional contact `<input>`.
- Mobile-first card layout matching `AlertListPage` and `AlertDetailPage` styles.
- Loading spinner on submit; inline error on failure; calls `onSuccess()` on submit completion.

### `MyReportsPage` (student)

- Fetches `getMyReports()` on mount.
- Each report card: incident type, zone, timestamp, `ReportStatusBadge`, admin note if present.
- When `status === "clarification_requested"`: shows the question from `clarificationHistory` prominently and renders a text input + submit button that calls `submitClarification`.
- Loading, empty, and error states using the same patterns as `AlertListPage`.

### `ReportsListPage` (admin)

- Status filter tabs: All / Submitted / Clarification / Verified / Rejected — same tab-bar pattern as `ActiveIncidentsPage`.
- Report cards: incident type, zone, reporter name, timestamp, `ReportStatusBadge`.
- 5-second poll while visible, same pattern as `AdminShell`'s existing list polling.
- Empty state.

### `ReportDetailPage` (admin)

- Fetches `getReport(id)` on mount and polls every 5 s.
- Displays full report: description, contact, clarification history timeline.
- Action buttons (`Verify`, `Reject`, `Request Clarification`) hidden when `status === "rejected"`.
- Reject and Request Clarification require a non-empty note before submit; enforced client-side.
- `Publish as Alert` button: shown only when `status === "verified"` **and** `publishedAlertId === null`.
- Clicking Publish transitions to the existing `CreateAlertPage` pre-filled with report values; on submit calls `publishReportAsAlert`.

### Shell Extensions (`App.tsx`)

**StudentShell** additions:
- New screen values: `"report"` | `"my-reports"`
- `handleSubmitReport(payload)` → calls `submitReport`, navigates to `"list"` on success
- `handleClarify(reportId, text)` → calls `submitClarification`, re-fetches my-reports
- `AlertListPage` receives `onReport` and `onMyReports` props

**AdminShell** additions:
- New screen values: `"reports"` | `"report-detail"`
- `selectedReportId` state
- `handleUpdateReportStatus(id, payload)` → calls `updateReportStatus`, re-fetches detail
- `handlePublishReport(reportId, alertPayload)` → calls `publishReportAsAlert`, navigates to new alert's detail
- Reports list polling when `screen === "reports"` (same 5 s interval and `visibilitychange` pattern)
- `ActiveIncidentsPage` receives `onReports` prop

---

## Error Handling

| Scenario | Backend | Frontend |
|---|---|---|
| Expired/missing token | HTTP 401 | Shell calls `onLogout()` (existing pattern) |
| Admin tries to submit report | HTTP 403 | Shown as inline form error |
| Student accesses another student's report | HTTP 403 | Treated as "not found" in UI to avoid leaking existence |
| Admin tries to list own reports via `/reports/mine` | HTTP 403 | N/A — endpoint not surfaced in admin UI |
| Invalid incident type or zone | HTTP 422 | Inline form error |
| Description too short | HTTP 422 | Inline form error |
| Status transition blocked (terminal or invalid) | HTTP 409 | Inline error on detail page |
| Publish non-verified report | HTTP 409 | "Publish as Alert" button hidden client-side; 409 shown as inline error on race |
| Publish already-published report | Returns existing alert (idempotent) | UI navigates to existing alert normally |
| Backend unreachable during poll | — | Same "Cannot reach server — retrying…" banner used by existing list pages |

---

## Testing Strategy

Property-based testing is not warranted here: the domain is a deterministic finite state machine (better covered by exhaustive example tests) and straightforward CRUD validation.

Recommended tests (backend, using `pytest`):

- `test_reports.py` — one test per valid status transition path; one test per invalid/terminal transition asserting HTTP 409; student ownership enforcement (HTTP 403 on another student's report); idempotent publish returns same alert on second call; audit rows written for each action.

Frontend verification is by manual smoke test against the running backend:

1. Student submits report → appears in admin list.
2. Admin requests clarification → student sees question and can respond → report returns to `submitted`.
3. Admin verifies report → "Publish as Alert" button appears → publish creates alert visible in existing incidents list.
4. Second publish call returns same alert, no duplicate.
5. All existing pages (alert list, admin incidents, audit log, acknowledgement) work without regression.
