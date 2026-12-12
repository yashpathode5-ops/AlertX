"""
Report service — incident report lifecycle.

The shared incident thread works like this:
  1. Student/faculty submits a report  -> IncidentReport row created
  2. Admin reviews, verifies           -> IncidentReport.status = verified
  3. Admin publishes                   -> Alert created with source_report_id = report.report_id
                                          IncidentReport.published_alert_id = alert.alert_id
  4. Rules engine fires, Dispatch rows created -> Responders see assignment
  5. Responder updates status          -> Dispatch row updated
  6. Admin posts alert update          -> AlertUpdate row (visible to student/faculty)
  7. Admin resolves alert              -> Alert.status = Resolved
                                          IncidentReport (original) still linked
"""

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from config import settings
from models.report import IncidentReport, ReportStatus, VALID_REPORT_TRANSITIONS
from models.alert import Alert
from models.user import User, Role
from schemas.report import ReportCreate, ReportStatusUpdate, ReportResponse, ReportListItem, PublishAlertPayload
from services.audit_service import write_audit


# ── Serialisers ────────────────────────────────────────────────────────────────

def _to_response(r: IncidentReport) -> ReportResponse:
    return ReportResponse(
        report_id=r.report_id,
        incident_type=r.incident_type,
        zone=r.zone,
        description=r.description,
        contact=r.contact,
        photo_data_url=r.photo_data_url,
        status=r.status,
        admin_note=r.admin_note,
        clarification_history=r.clarification_history or [],
        published_alert_id=r.published_alert_id,
        submitter_name=r.submitter.name,
        reviewer_name=r.reviewer.name if r.reviewer else None,
        created_at=r.created_at,
        updated_at=r.updated_at,
    )


def _to_list_item(r: IncidentReport) -> ReportListItem:
    return ReportListItem(
        report_id=r.report_id,
        incident_type=r.incident_type,
        zone=r.zone,
        status=r.status,
        admin_note=r.admin_note,
        published_alert_id=r.published_alert_id,
        submitter_name=r.submitter.name,
        created_at=r.created_at,
        updated_at=r.updated_at,
    )


# ── Create ─────────────────────────────────────────────────────────────────────

def create_report(db: Session, payload: ReportCreate, submitter: User) -> ReportResponse:
    if payload.incident_type not in settings.VALID_INCIDENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"incident_type must be one of {settings.VALID_INCIDENT_TYPES}",
        )
    if not payload.zone.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="zone must be a non-empty string",
        )

    report = IncidentReport(
        report_id=f"r-{uuid.uuid4().hex[:8]}",
        incident_type=payload.incident_type,
        zone=payload.zone.strip(),
        description=payload.description.strip(),
        contact=payload.contact,
        photo_data_url=payload.photo_data_url,
        submitted_by=submitter.id,
        status=ReportStatus.SUBMITTED,
        clarification_history=[],
    )
    db.add(report)
    db.flush()  # get report.id
    write_audit(
        db, actor_id=submitter.id, action="submit_report",
        detail={"report_id": report.report_id, "incident_type": payload.incident_type, "zone": payload.zone},
    )
    db.commit()
    db.refresh(report)
    return _to_response(report)


# ── Read ───────────────────────────────────────────────────────────────────────

def list_my_reports(db: Session, submitter: User) -> list[ReportListItem]:
    reports = (
        db.query(IncidentReport)
        .filter(IncidentReport.submitted_by == submitter.id)
        .order_by(IncidentReport.created_at.desc())
        .all()
    )
    return [_to_list_item(r) for r in reports]


def list_all_reports(
    db: Session,
    status_filter: Optional[str] = None,
) -> list[ReportListItem]:
    q = db.query(IncidentReport)
    if status_filter:
        q = q.filter(IncidentReport.status == status_filter)
    reports = q.order_by(IncidentReport.created_at.desc()).all()
    return [_to_list_item(r) for r in reports]


def get_report(db: Session, report_id: str, current_user: User) -> ReportResponse:
    report = db.query(IncidentReport).filter(IncidentReport.report_id == report_id).first()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    # Students/faculty can only read their own reports
    if current_user.role in (Role.STUDENT, Role.FACULTY):
        if report.submitted_by != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return _to_response(report)


# ── Admin status transitions ───────────────────────────────────────────────────

def update_report_status(
    db: Session, report_id: str, payload: ReportStatusUpdate, admin: User
) -> ReportResponse:
    report = db.query(IncidentReport).filter(IncidentReport.report_id == report_id).first()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

    allowed = VALID_REPORT_TRANSITIONS.get(report.status, set())
    if payload.status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot transition from '{report.status}' to '{payload.status}'.",
        )

    # Reject and clarification_requested require a note
    if payload.status in ("rejected", "clarification_requested"):
        if not payload.admin_note or not payload.admin_note.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"A note is required when setting status to '{payload.status}'.",
            )

    # If requesting clarification, append to clarification_history
    if payload.status == "clarification_requested":
        history = list(report.clarification_history or [])
        history.append({
            "question": payload.admin_note.strip(),
            "response": None,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })
        report.clarification_history = history

    report.status = payload.status
    report.admin_note = payload.admin_note.strip() if payload.admin_note else report.admin_note
    report.reviewed_by = admin.id
    report.updated_at = datetime.now(timezone.utc)

    action_map = {
        "verified": "verify_report",
        "rejected": "reject_report",
        "clarification_requested": "request_clarification",
    }
    write_audit(
        db, actor_id=admin.id,
        action=action_map.get(payload.status, "update_report_status"),
        detail={"report_id": report_id, "new_status": payload.status},
    )
    db.commit()
    db.refresh(report)
    return _to_response(report)


# ── Student clarification response ─────────────────────────────────────────────

def submit_clarification(
    db: Session, report_id: str, response_text: str, submitter: User
) -> ReportResponse:
    report = db.query(IncidentReport).filter(IncidentReport.report_id == report_id).first()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    if report.submitted_by != submitter.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if report.status != ReportStatus.CLARIFICATION_REQUESTED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Report is not awaiting clarification.",
        )

    # Update the last unanswered clarification entry
    history = list(report.clarification_history or [])
    for entry in reversed(history):
        if entry.get("response") is None:
            entry["response"] = response_text.strip()
            break

    report.clarification_history = history
    report.status = ReportStatus.SUBMITTED   # back to submitted after responding
    report.updated_at = datetime.now(timezone.utc)

    write_audit(
        db, actor_id=submitter.id, action="submit_clarification",
        detail={"report_id": report_id},
    )
    db.commit()
    db.refresh(report)
    return _to_response(report)


# ── Publish as official alert (the integration join point) ────────────────────

def publish_as_alert(
    db: Session, report_id: str, payload: PublishAlertPayload, admin: User
) -> dict:
    """
    Convert a verified IncidentReport into an official Alert.
    - Idempotent: if published_alert_id is already set, return the existing alert.
    - Sets Alert.source_report_id = report.report_id  (alert points back at report)
    - Sets report.published_alert_id = alert.alert_id  (report points at alert)
    This creates the shared incident record visible to all four roles.
    """
    report = db.query(IncidentReport).filter(IncidentReport.report_id == report_id).first()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

    if report.status != ReportStatus.VERIFIED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Only verified reports can be published. Current status: '{report.status}'.",
        )

    # Idempotent: already published
    if report.published_alert_id:
        existing = db.query(Alert).filter(Alert.alert_id == report.published_alert_id).first()
        if existing:
            return {"already_published": True, "alert_id": existing.alert_id}

    # Import here to avoid circular imports
    from schemas.alert import AlertCreate
    from services.alert_service import create_alert

    # Build alert payload — admin overrides take priority; fall back to report values
    severity_default = "High"
    zones_default = [report.zone] if report.zone not in ("campus-wide",) else ["campus-wide"]

    alert_payload = AlertCreate(
        title=payload.title or f"{report.incident_type.title()} Incident — {report.zone}",
        message=payload.message or report.description,
        instructions=payload.instructions or "Follow campus safety procedures and await further instructions.",
        severity=payload.severity or severity_default,
        incident_type=payload.incident_type or report.incident_type,
        zones=payload.zones or zones_default,
    )

    alert_response = create_alert(db, alert_payload, admin)

    # Stamp source_report_id on the newly created alert
    new_alert = db.query(Alert).filter(Alert.alert_id == alert_response.alert_id).first()
    if new_alert:
        new_alert.source_report_id = report.report_id
        db.commit()

    # Stamp published_alert_id on the report
    report.published_alert_id = alert_response.alert_id
    report.updated_at = datetime.now(timezone.utc)
    write_audit(
        db, actor_id=admin.id, action="publish_report_as_alert",
        alert_id=alert_response.alert_id,
        detail={"report_id": report_id, "alert_id": alert_response.alert_id},
    )
    db.commit()

    return {"already_published": False, "alert_id": alert_response.alert_id}
