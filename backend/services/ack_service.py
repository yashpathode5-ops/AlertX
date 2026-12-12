"""
Acknowledgement service — idempotent acknowledgement and stats calculation.

Idempotent: a second ack returns 200 with already_acknowledged=True, not an error.
Stats returns student NAMES (not user_id strings) for acknowledged and pending lists.
"""

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from models.alert import Alert, AlertStatus
from models.ack import Acknowledgement
from models.user import User, Role
from schemas.ack import AckResponse, StatsResponse


def acknowledge(db: Session, alert_id: str, current_user: User) -> AckResponse:
    """
    Record the acknowledgement for a student or faculty member.
    Checks alert exists, is not resolved, and user is in a targeted zone.
    Idempotent: second call returns already_acknowledged=True.
    """
    alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    if alert.status == AlertStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This alert has already been resolved and cannot be acknowledged.",
        )

    if "campus-wide" not in alert.zones and current_user.zone not in alert.zones:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This alert does not cover your zone. No acknowledgement is required.",
        )

    # Idempotency check
    existing = (
        db.query(Acknowledgement)
        .filter(Acknowledgement.alert_id == alert.id, Acknowledgement.user_id == current_user.id)
        .first()
    )
    if existing:
        return AckResponse(
            alert_id=alert.alert_id,
            already_acknowledged=True,
            acked_at=existing.acked_at,
        )

    ack = Acknowledgement(
        alert_id=alert.id,
        user_id=current_user.id,
        acked_at=datetime.now(timezone.utc),
    )
    db.add(ack)
    try:
        db.commit()
        db.refresh(ack)
        return AckResponse(
            alert_id=alert.alert_id,
            already_acknowledged=False,
            acked_at=ack.acked_at,
        )
    except IntegrityError:
        db.rollback()
        existing = (
            db.query(Acknowledgement)
            .filter(Acknowledgement.alert_id == alert.id, Acknowledgement.user_id == current_user.id)
            .first()
        )
        return AckResponse(
            alert_id=alert.alert_id,
            already_acknowledged=True,
            acked_at=existing.acked_at,
        )


def get_stats(db: Session, alert_id: str) -> StatsResponse:
    """
    Returns targeted count, acknowledged count, and lists of student NAMES
    (not user_id strings) for acknowledged and pending students.
    """
    alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    # All targeted students and faculty
    q = db.query(User).filter(User.role.in_([Role.STUDENT, Role.FACULTY]))
    if "campus-wide" not in alert.zones:
        q = q.filter(User.zone.in_(alert.zones))
    targeted_users: list[User] = q.all()

    targeted_ids = {u.id for u in targeted_users}

    # Who has acknowledged
    acks = (
        db.query(Acknowledgement)
        .filter(
            Acknowledgement.alert_id == alert.id,
            Acknowledgement.user_id.in_(targeted_ids),
        )
        .all()
    )
    acked_user_ids = {a.user_id for a in acks}

    # Build name lists
    acknowledged_names = sorted(
        u.name for u in targeted_users if u.id in acked_user_ids
    )
    pending_names = sorted(
        u.name for u in targeted_users if u.id not in acked_user_ids
    )

    return StatsResponse(
        alert_id=alert.alert_id,
        targeted=len(targeted_ids),
        acknowledged=len(acked_user_ids),
        acknowledged_names=acknowledged_names,
        pending_names=pending_names,
    )
