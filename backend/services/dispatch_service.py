"""
Dispatch service — manages team assignment lifecycle.

Auto-dispatch: when alert_service.create_alert fires, it calls
create_dispatches_for_alert() which creates one Dispatch row per
dispatched_team on the alert.

Responder workflow:
  1. list_my_dispatches()      — responder sees all assignments for their team
  2. accept_dispatch()         — sets status = accepted
  3. decline_dispatch()        — sets status = declined (requires reason)
  4. update_dispatch_status()  — responding → arrived → in_progress
  5. resolve_dispatch()        — sets status = resolved with closure details
  6. request_assistance()      — appends to assistance_requests list

Admin workflow:
  - list_all_dispatches()      — all dispatches, optional alert_id filter
  - reassign_dispatch()        — creates a new dispatch for a different team
"""

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.dispatch import Dispatch, DispatchStatus
from models.alert import Alert
from models.user import User, Role
from services.audit_service import write_audit


# ── Valid forward transitions ──────────────────────────────────────────────────

VALID_TRANSITIONS: dict[str, set[str]] = {
    DispatchStatus.ASSIGNED:    {DispatchStatus.ACCEPTED, DispatchStatus.DECLINED},
    DispatchStatus.ACCEPTED:    {DispatchStatus.RESPONDING, DispatchStatus.ESCALATED},
    DispatchStatus.RESPONDING:  {DispatchStatus.ARRIVED, DispatchStatus.ESCALATED},
    DispatchStatus.ARRIVED:     {DispatchStatus.IN_PROGRESS, DispatchStatus.ESCALATED},
    DispatchStatus.IN_PROGRESS: {DispatchStatus.RESOLVED, DispatchStatus.ESCALATED},
    DispatchStatus.DECLINED:    set(),
    DispatchStatus.RESOLVED:    set(),
    DispatchStatus.ESCALATED:   set(),
}


# ── Helpers ────────────────────────────────────────────────────────────────────

def _append_history(dispatch: Dispatch, new_status: str, note: str, responder_id: int) -> None:
    history = list(dispatch.status_history or [])
    history.append({
        "status":       new_status,
        "note":         note,
        "timestamp":    datetime.now(timezone.utc).isoformat(),
        "responder_id": responder_id,
    })
    dispatch.status_history = history
    dispatch.updated_at = datetime.now(timezone.utc)


def _check_ownership(dispatch: Dispatch, responder: User) -> None:
    """Responder must belong to the dispatch's team to act on it."""
    if responder.team != dispatch.team_name:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this dispatch team.",
        )


# ── Auto-dispatch on alert creation ───────────────────────────────────────────

def create_dispatches_for_alert(db: Session, alert: Alert) -> list[Dispatch]:
    """
    Called by alert_service immediately after a new alert is committed.
    Creates one Dispatch row per dispatched_team on the alert.
    Returns the list of created dispatches (for audit/response).
    """
    dispatches: list[Dispatch] = []
    for team_name in alert.dispatched_teams or []:
        d = Dispatch(
            dispatch_id=f"d-{uuid.uuid4().hex[:8]}",
            alert_id=alert.id,
            team_name=team_name,
            status=DispatchStatus.ASSIGNED,
            status_history=[{
                "status":    DispatchStatus.ASSIGNED,
                "note":      "Auto-dispatched on alert creation",
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "responder_id": None,
            }],
        )
        db.add(d)
        dispatches.append(d)
    db.commit()
    for d in dispatches:
        db.refresh(d)
    return dispatches


# ── Responder queries ──────────────────────────────────────────────────────────

def list_my_dispatches(
    db: Session,
    responder: User,
    active_only: bool = False,
) -> list[Dispatch]:
    """Return all dispatches for the responder's team, newest-first."""
    q = db.query(Dispatch).filter(Dispatch.team_name == responder.team)
    if active_only:
        q = q.filter(Dispatch.status.in_(list(DispatchStatus.ACTIVE)))
    return q.order_by(Dispatch.created_at.desc()).all()


def get_dispatch(db: Session, dispatch_id: str) -> Dispatch:
    d = db.query(Dispatch).filter(Dispatch.dispatch_id == dispatch_id).first()
    if not d:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dispatch not found")
    return d


# ── Responder actions ──────────────────────────────────────────────────────────

def accept_dispatch(db: Session, dispatch_id: str, responder: User) -> Dispatch:
    d = get_dispatch(db, dispatch_id)
    _check_ownership(d, responder)
    if DispatchStatus.ACCEPTED not in VALID_TRANSITIONS.get(d.status, set()):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,
                            detail=f"Cannot accept from status '{d.status}'.")
    d.status = DispatchStatus.ACCEPTED
    d.handled_by = responder.id
    _append_history(d, DispatchStatus.ACCEPTED, "Assignment accepted", responder.id)
    write_audit(db, actor_id=responder.id, action="accept_dispatch",
                detail={"dispatch_id": dispatch_id, "alert_id": d.alert.alert_id})
    db.commit()
    db.refresh(d)
    return d


def decline_dispatch(db: Session, dispatch_id: str, reason: str, responder: User) -> Dispatch:
    if not reason or not reason.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="A reason is required when declining an assignment.")
    d = get_dispatch(db, dispatch_id)
    _check_ownership(d, responder)
    if DispatchStatus.DECLINED not in VALID_TRANSITIONS.get(d.status, set()):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,
                            detail=f"Cannot decline from status '{d.status}'.")
    d.status = DispatchStatus.DECLINED
    d.handled_by = responder.id
    d.decline_reason = reason.strip()
    _append_history(d, DispatchStatus.DECLINED, reason.strip(), responder.id)
    write_audit(db, actor_id=responder.id, action="decline_dispatch",
                detail={"dispatch_id": dispatch_id, "reason": reason.strip()})
    db.commit()
    db.refresh(d)
    return d


def update_status(
    db: Session, dispatch_id: str, new_status: str, note: str, responder: User
) -> Dispatch:
    d = get_dispatch(db, dispatch_id)
    _check_ownership(d, responder)
    allowed = VALID_TRANSITIONS.get(d.status, set())
    if new_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Transition from '{d.status}' to '{new_status}' is not allowed.",
        )
    d.status = new_status
    d.handled_by = responder.id
    _append_history(d, new_status, note or "", responder.id)
    write_audit(db, actor_id=responder.id, action="update_dispatch_status",
                detail={"dispatch_id": dispatch_id, "new_status": new_status})
    db.commit()
    db.refresh(d)
    return d


def resolve_dispatch(
    db: Session,
    dispatch_id: str,
    actions_taken: str,
    resolution_notes: str,
    photo_data_url: Optional[str],
    responder: User,
) -> Dispatch:
    if not actions_taken or not actions_taken.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="Actions taken description is required for resolution.")
    d = get_dispatch(db, dispatch_id)
    _check_ownership(d, responder)
    if DispatchStatus.RESOLVED not in VALID_TRANSITIONS.get(d.status, set()):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,
                            detail=f"Cannot resolve from status '{d.status}'.")
    d.status = DispatchStatus.RESOLVED
    d.handled_by = responder.id
    d.actions_taken = actions_taken.strip()
    d.resolution_notes = resolution_notes.strip() if resolution_notes else None
    d.photo_data_url = photo_data_url
    _append_history(d, DispatchStatus.RESOLVED, actions_taken.strip(), responder.id)
    write_audit(db, actor_id=responder.id, action="resolve_dispatch",
                detail={"dispatch_id": dispatch_id, "alert_id": d.alert.alert_id})
    db.commit()
    db.refresh(d)
    return d


def request_assistance(db: Session, dispatch_id: str, text: str, responder: User) -> Dispatch:
    if not text or not text.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="Request text is required.")
    d = get_dispatch(db, dispatch_id)
    _check_ownership(d, responder)
    if d.status in DispatchStatus.TERMINAL:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT,
                            detail="Cannot request assistance on a closed dispatch.")
    requests = list(d.assistance_requests or [])
    requests.append({"text": text.strip(), "timestamp": datetime.now(timezone.utc).isoformat()})
    d.assistance_requests = requests
    d.updated_at = datetime.now(timezone.utc)
    write_audit(db, actor_id=responder.id, action="request_assistance",
                detail={"dispatch_id": dispatch_id, "text": text.strip()})
    db.commit()
    db.refresh(d)
    return d


def update_availability(db: Session, responder: User, availability: str) -> User:
    valid = {"available", "busy", "off_duty"}
    if availability not in valid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail=f"availability must be one of {valid}")
    responder.availability = availability
    db.commit()
    db.refresh(responder)
    return responder


# ── Admin queries ──────────────────────────────────────────────────────────────

def list_all_dispatches(
    db: Session,
    alert_id: Optional[str] = None,
    team: Optional[str] = None,
) -> list[Dispatch]:
    q = db.query(Dispatch)
    if alert_id:
        alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
        if alert:
            q = q.filter(Dispatch.alert_id == alert.id)
    if team:
        q = q.filter(Dispatch.team_name == team)
    return q.order_by(Dispatch.created_at.desc()).all()
