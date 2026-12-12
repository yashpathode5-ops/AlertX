"""
Alert service â€” create, list, get, update, resolve.

Zone filtering is enforced here (service layer), not at the router.
The caller passes the full User ORM object whose role and zone were
re-fetched from SQLite â€” never from the JWT payload.
"""

import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from config import settings
from models.alert import Alert, AlertUpdate, AlertStatus, NotifyStatus, Severity, IncidentType
from models.user import User, Role
from schemas.alert import AlertCreate, AlertResponse, AlertListItem, AlertUpdateResponse, UpdateCreate
from services.audit_service import write_audit
from services.rules_service import evaluate_rules
from services import notification_service
from services import dispatch_service


# â”€â”€ Validation helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def _validate_alert_input(payload: AlertCreate) -> None:
    if payload.severity not in Severity.choices:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"severity must be one of {list(Severity.choices)}",
        )
    if payload.incident_type not in IncidentType.choices:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"incident_type must be one of {list(IncidentType.choices)}",
        )
    invalid_zones = [z for z in payload.zones if z not in settings.VALID_ZONES]
    if invalid_zones:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid zones: {invalid_zones}. Valid: {settings.VALID_ZONES}",
        )


# â”€â”€ Create â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def create_alert(db: Session, payload: AlertCreate, creator: User) -> AlertResponse:
    """
    1. Validate input.
    2. Evaluate rules (all matches, merged/deduplicated).
    3. Persist alert + audit in one transaction.
    4. Dispatch notifications in a separate try/except (failure safe).
    5. Update notify_status and return response.
    """
    _validate_alert_input(payload)

    # Step 2: rules engine
    rule_result = evaluate_rules(db, payload.incident_type, payload.severity, payload.zones)

    # Step 3: persist alert
    alert = Alert(
        alert_id=f"a-{uuid.uuid4().hex[:8]}",
        title=payload.title,
        message=payload.message,
        instructions=payload.instructions,
        severity=payload.severity,
        incident_type=payload.incident_type,
        zones=payload.zones,
        status=AlertStatus.ACTIVE,
        notify_status=NotifyStatus.PENDING,
        dispatched_teams=rule_result.dispatched_teams,
        dispatched_actions=rule_result.dispatched_actions,
        created_by=creator.id,
    )
    db.add(alert)
    write_audit(db, actor_id=creator.id, action="create_alert")
    db.commit()
    db.refresh(alert)

    # Step 4: notifications â€” isolated; failure does NOT roll back the alert
    notify_status = notification_service.dispatch(db, alert)

    # Step 5: auto-dispatch to response teams (isolated; failure safe)
    try:
        dispatch_service.create_dispatches_for_alert(db, alert)
    except Exception:
        pass  # dispatch creation failure never rolls back the alert

    # Step 6: update notify_status on the already-committed alert
    alert.notify_status = notify_status
    db.commit()
    db.refresh(alert)

    # Update the audit row's alert_id now that we have it
    # (re-write a new audit entry with the alert_id for completeness)
    write_audit(db, actor_id=creator.id, action="create_alert", alert_id=alert.alert_id,
                detail={"title": alert.title, "severity": alert.severity,
                        "incident_type": alert.incident_type})
    db.commit()

    return _to_response(alert, db)


# â”€â”€ List â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def list_alerts(
    db: Session,
    current_user: User,
    alert_status: str | None = None,
) -> list[AlertListItem]:
    """
    Admins see all alerts. Students see only alerts for their zone or campus-wide.
    alert_status filter: "active" (Active + Updated) or "resolved".
    """
    query = db.query(Alert)

    if alert_status == "active":
        query = query.filter(Alert.status.in_([AlertStatus.ACTIVE, AlertStatus.UPDATED]))
    elif alert_status == "resolved":
        query = query.filter(Alert.status == AlertStatus.RESOLVED)

    if current_user.role == Role.STUDENT or current_user.role == Role.FACULTY:
        # Zone filtering: return alerts that include the user's zone OR campus-wide
        alerts = query.order_by(Alert.created_at.desc()).all()
        alerts = [
            a for a in alerts
            if "campus-wide" in a.zones or current_user.zone in a.zones
        ]
    else:
        alerts = query.order_by(Alert.created_at.desc()).all()

    return [_to_list_item(a) for a in alerts]


# â”€â”€ Get one â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def get_alert(db: Session, alert_id: str, current_user: User) -> AlertResponse:
    alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    if current_user.role in (Role.STUDENT, Role.FACULTY):
        if "campus-wide" not in alert.zones and current_user.zone not in alert.zones:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not in a targeted zone for this alert",
            )

    return _to_response(alert, db)


# â”€â”€ Add update â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def add_update(
    db: Session,
    alert_id: str,
    payload: UpdateCreate,
    admin: User,
) -> AlertResponse:
    alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    if alert.status == AlertStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot add updates to a resolved alert",
        )

    update = AlertUpdate(
        alert_id=alert.id,
        message=payload.message,
        created_by=admin.id,
    )
    db.add(update)
    alert.status = AlertStatus.UPDATED
    write_audit(db, actor_id=admin.id, action="add_update", alert_id=alert.alert_id,
                detail={"message": payload.message})
    db.commit()
    db.refresh(alert)
    return _to_response(alert, db)


# â”€â”€ Resolve â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def resolve_alert(db: Session, alert_id: str, admin: User) -> AlertResponse:
    alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    if alert.status == AlertStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Alert is already resolved",
        )

    alert.status = AlertStatus.RESOLVED
    alert.resolved_at = datetime.now(timezone.utc)
    write_audit(db, actor_id=admin.id, action="resolve_alert", alert_id=alert.alert_id)
    db.commit()
    db.refresh(alert)
    return _to_response(alert, db)


# â”€â”€ Serialisation helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def _to_list_item(alert: Alert) -> AlertListItem:
    return AlertListItem(
        alert_id=alert.alert_id,
        title=alert.title,
        severity=alert.severity,
        incident_type=alert.incident_type,
        zones=alert.zones,
        status=alert.status,
        created_at=alert.created_at,
    )


def _to_response(alert: Alert, db: Session) -> AlertResponse:
    updates = [
        AlertUpdateResponse(
            message=u.message,
            created_at=u.created_at,
            created_by=u.author.user_id,
        )
        for u in alert.updates
    ]
    return AlertResponse(
        alert_id=alert.alert_id,
        title=alert.title,
        message=alert.message,
        instructions=alert.instructions,
        severity=alert.severity,
        incident_type=alert.incident_type,
        zones=alert.zones,
        status=alert.status,
        notify_status=alert.notify_status,
        dispatched_teams=alert.dispatched_teams or [],
        dispatched_actions=alert.dispatched_actions or [],
        created_at=alert.created_at,
        resolved_at=alert.resolved_at,
        updates=updates,
        source_report_id=getattr(alert, "source_report_id", None),
    )
