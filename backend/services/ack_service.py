"""
Acknowledgement service — idempotent acknowledgement and stats calculation.

Idempotent means a second ack returns 200, not an error. The UNIQUE constraint
on (alert_id, user_id) makes duplicate inserts impossible at the DB level.
"""

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from config import settings
from models.alert import Alert, AlertStatus
from models.ack import Acknowledgement
from models.user import User, Role
from schemas.ack import AckResponse, StatsResponse


def acknowledge(db: Session, alert_id: str, student: User) -> AckResponse:
    """
    Record the student's acknowledgement. Checks:
      - Alert exists
      - Alert is not resolved
      - Student's zone matches the alert's zones
      - Idempotency: returns existing ack if already acknowledged
    """
    alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    if alert.status == AlertStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot acknowledge a resolved alert",
        )

    # Zone check: student can only ack alerts for their zone or campus-wide
    if "campus-wide" not in alert.zones and student.zone not in alert.zones:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not in a targeted zone for this alert",
        )

    # Check for existing ack (idempotency)
    existing = (
        db.query(Acknowledgement)
        .filter(Acknowledgement.alert_id == alert.id, Acknowledgement.user_id == student.id)
        .first()
    )
    if existing:
        return AckResponse(
            alert_id=alert.alert_id,
            already_acknowledged=True,
            acked_at=existing.acked_at,
        )

    # Insert new ack
    ack = Acknowledgement(
        alert_id=alert.id,
        user_id=student.id,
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
        # Race condition: another concurrent request inserted the same ack
        db.rollback()
        existing = (
            db.query(Acknowledgement)
            .filter(Acknowledgement.alert_id == alert.id, Acknowledgement.user_id == student.id)
            .first()
        )
        return AckResponse(
            alert_id=alert.alert_id,
            already_acknowledged=True,
            acked_at=existing.acked_at,
        )


def get_stats(db: Session, alert_id: str) -> StatsResponse:
    """
    Compute targeted, acknowledged and pending counts.
    Targeted = count of students in the alert's zones (or all students for campus-wide).
    """
    alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    # Compute targeted students
    if "campus-wide" in alert.zones:
        targeted_users = db.query(User).filter(User.role == Role.STUDENT).all()
    else:
        targeted_users = (
            db.query(User)
            .filter(User.role == Role.STUDENT, User.zone.in_(alert.zones))
            .all()
        )

    targeted_ids = {u.id for u in targeted_users}
    targeted_user_ids_str = {u.user_id for u in targeted_users}

    # Compute acknowledged
    acks = (
        db.query(Acknowledgement)
        .filter(Acknowledgement.alert_id == alert.id, Acknowledgement.user_id.in_(targeted_ids))
        .all()
    )
    acked_ids = {ack.user_id for ack in acks}
    acked_user_ids_str = {u.user_id for u in targeted_users if u.id in acked_ids}

    # Pending = targeted - acknowledged
    pending_user_ids_str = sorted(targeted_user_ids_str - acked_user_ids_str)

    return StatsResponse(
        alert_id=alert.alert_id,
        targeted=len(targeted_ids),
        acknowledged=len(acked_ids),
        pending_user_ids=pending_user_ids_str,
    )
