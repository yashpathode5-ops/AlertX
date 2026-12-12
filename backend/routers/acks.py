"""
Acknowledgement router: acknowledge and stats.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from dependencies import get_db, require_admin, require_student_or_faculty
from models.user import User
from schemas.ack import AckResponse, StatsResponse
from services import ack_service

router = APIRouter(prefix="/alerts", tags=["Acknowledgements"])


@router.post("/{alert_id}/ack", response_model=AckResponse)
def acknowledge(
    alert_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student_or_faculty),
):
    """
    Student or Faculty only. Idempotent: a second call returns the existing ack with
    already_acknowledged=True, not an error.
    Zone match enforced server-side.
    """
    return ack_service.acknowledge(db, alert_id, current_user)


@router.get("/{alert_id}/stats", response_model=StatsResponse)
def get_stats(
    alert_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. Returns targeted/acknowledged/pending counts."""
    return ack_service.get_stats(db, alert_id)
