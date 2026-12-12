"""
Dispatches router.

Responder endpoints — all require the 'responder' role:
  GET  /dispatches/mine               — list own team's dispatches
  GET  /dispatches/{dispatch_id}      — get one dispatch
  POST /dispatches/{dispatch_id}/accept
  POST /dispatches/{dispatch_id}/decline
  POST /dispatches/{dispatch_id}/status   — update lifecycle status
  POST /dispatches/{dispatch_id}/resolve  — close with resolution report
  POST /dispatches/{dispatch_id}/assistance — request more resources
  PATCH /dispatches/availability           — update own availability

Admin endpoints — all require the 'admin' role:
  GET  /dispatches                    — list all dispatches (optional filters)
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from dependencies import get_db, require_admin, require_responder
from models.user import User
from models.dispatch import Dispatch
from schemas.dispatch import (
    DispatchResponse, DeclinePayload, StatusUpdatePayload,
    ResolvePayload, AssistanceRequestPayload, AvailabilityPayload,
)
from services import dispatch_service

router = APIRouter(prefix="/dispatches", tags=["Dispatches"])


def _to_response(d: Dispatch) -> DispatchResponse:
    alert = d.alert
    return DispatchResponse(
        dispatch_id=d.dispatch_id,
        alert_id=alert.alert_id,
        alert_title=alert.title,
        alert_severity=alert.severity,
        alert_zones=alert.zones or [],
        alert_incident_type=alert.incident_type,
        alert_message=alert.message,
        alert_instructions=alert.instructions,
        team_name=d.team_name,
        status=d.status,
        decline_reason=d.decline_reason,
        status_history=d.status_history or [],
        actions_taken=d.actions_taken,
        resolution_notes=d.resolution_notes,
        assistance_requests=d.assistance_requests or [],
        handler_name=d.handler.name if d.handler else None,
        created_at=d.created_at,
        updated_at=d.updated_at,
    )


# ── Responder endpoints ────────────────────────────────────────────────────────

@router.get("/mine", response_model=list[DispatchResponse])
def get_my_dispatches(
    active_only: bool = Query(False),
    db: Session = Depends(get_db),
    responder: User = Depends(require_responder),
):
    """List all dispatches assigned to the current responder's team."""
    dispatches = dispatch_service.list_my_dispatches(db, responder, active_only=active_only)
    return [_to_response(d) for d in dispatches]


@router.get("/{dispatch_id}", response_model=DispatchResponse)
def get_dispatch(
    dispatch_id: str,
    db: Session = Depends(get_db),
    responder: User = Depends(require_responder),
):
    """Responder: get a single dispatch. Must belong to the same team."""
    d = dispatch_service.get_dispatch(db, dispatch_id)
    if d.team_name != responder.team:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="You are not assigned to this dispatch team.")
    return _to_response(d)


@router.post("/{dispatch_id}/accept", response_model=DispatchResponse)
def accept(
    dispatch_id: str,
    db: Session = Depends(get_db),
    responder: User = Depends(require_responder),
):
    """Accept an assigned dispatch."""
    return _to_response(dispatch_service.accept_dispatch(db, dispatch_id, responder))


@router.post("/{dispatch_id}/decline", response_model=DispatchResponse)
def decline(
    dispatch_id: str,
    payload: DeclinePayload,
    db: Session = Depends(get_db),
    responder: User = Depends(require_responder),
):
    """Decline a dispatch with a required reason."""
    return _to_response(dispatch_service.decline_dispatch(db, dispatch_id, payload.reason, responder))


@router.post("/{dispatch_id}/status", response_model=DispatchResponse)
def update_status(
    dispatch_id: str,
    payload: StatusUpdatePayload,
    db: Session = Depends(get_db),
    responder: User = Depends(require_responder),
):
    """Update dispatch lifecycle status (responding → arrived → in_progress, etc.)."""
    return _to_response(
        dispatch_service.update_status(db, dispatch_id, payload.new_status, payload.note, responder)
    )


@router.post("/{dispatch_id}/resolve", response_model=DispatchResponse)
def resolve(
    dispatch_id: str,
    payload: ResolvePayload,
    db: Session = Depends(get_db),
    responder: User = Depends(require_responder),
):
    """Close a dispatch with resolution report and optional photo."""
    return _to_response(
        dispatch_service.resolve_dispatch(
            db, dispatch_id,
            payload.actions_taken, payload.resolution_notes,
            payload.photo_data_url, responder,
        )
    )


@router.post("/{dispatch_id}/assistance", response_model=DispatchResponse)
def request_assistance(
    dispatch_id: str,
    payload: AssistanceRequestPayload,
    db: Session = Depends(get_db),
    responder: User = Depends(require_responder),
):
    """Request additional resources or assistance for an active dispatch."""
    return _to_response(
        dispatch_service.request_assistance(db, dispatch_id, payload.text, responder)
    )


@router.patch("/availability", response_model=dict)
def update_availability(
    payload: AvailabilityPayload,
    db: Session = Depends(get_db),
    responder: User = Depends(require_responder),
):
    """Update the responder's own availability status."""
    user = dispatch_service.update_availability(db, responder, payload.availability)
    return {"availability": user.availability}


# ── Admin endpoints ────────────────────────────────────────────────────────────

@router.get("", response_model=list[DispatchResponse])
def list_all(
    alert_id: Optional[str] = Query(None),
    team: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin: list all dispatches. Optional alert_id and team filters."""
    dispatches = dispatch_service.list_all_dispatches(db, alert_id=alert_id, team=team)
    return [_to_response(d) for d in dispatches]
