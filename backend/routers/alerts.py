"""
Alerts router: create, list, get, add update, resolve.
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from dependencies import get_db, get_current_user, require_admin
from models.user import User
from schemas.alert import AlertCreate, AlertResponse, AlertListItem, UpdateCreate
from services import alert_service

router = APIRouter(prefix="/alerts", tags=["Alerts"])


@router.post("", response_model=AlertResponse, status_code=201)
def create_alert(
    payload: AlertCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. Creates an alert, evaluates rules, dispatches notifications."""
    return alert_service.create_alert(db, payload, admin)


@router.get("", response_model=list[AlertListItem])
def list_alerts(
    status_filter: Optional[str] = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List alerts. Admins see all; students see only their zone + campus-wide.
    ?status=active → Active + Updated
    ?status=resolved → Resolved only
    """
    return alert_service.list_alerts(db, current_user, alert_status=status_filter)


@router.get("/{alert_id}", response_model=AlertResponse)
def get_alert(
    alert_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get one alert with full timeline. Zone-filtered for students."""
    return alert_service.get_alert(db, alert_id, current_user)


@router.post("/{alert_id}/updates", response_model=AlertResponse)
def add_update(
    alert_id: str,
    payload: UpdateCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. Add an incident update. Changes status to Updated."""
    return alert_service.add_update(db, alert_id, payload, admin)


@router.post("/{alert_id}/resolve", response_model=AlertResponse)
def resolve_alert(
    alert_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. Resolve an alert. Status becomes Resolved (final)."""
    return alert_service.resolve_alert(db, alert_id, admin)
