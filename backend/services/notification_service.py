"""
Local notification service — SQLite-based replacement for SNS.

Guarantees:
- A failure here NEVER rolls back the alert that was already committed.
  The caller (alert_service) commits the alert in its own transaction first,
  then calls dispatch() in a separate try/except.
- status="sent" means the NotificationLog row was written.
  It does NOT mean the student has seen or read the alert.
  Acknowledgement (Acknowledgement table) is the only confirmed receipt.
"""

import logging
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from models.alert import Alert
from models.notification import NotificationLog, NotificationChannel, NotificationStatus
from models.user import User, Role

logger = logging.getLogger(__name__)


def dispatch(db: Session, alert: Alert) -> str:
    """
    Write one NotificationLog row per targeted student.
    Returns the final notify_status ("sent" or "failed").

    This function has its OWN try/except and its OWN commit so that any
    failure here is isolated from the alert creation transaction.
    """
    try:
        targeted_users = _get_targeted_users(db, alert.zones)
        payload = {
            "alert_id": alert.alert_id,
            "title": alert.title,
            "severity": alert.severity,
            "zones": alert.zones,
        }

        for user in targeted_users:
            log_entry = NotificationLog(
                alert_id=alert.id,
                channel=NotificationChannel.IN_APP,
                recipient_id=user.id,
                payload=payload,
                status=NotificationStatus.SENT,
                sent_at=datetime.now(timezone.utc),
            )
            db.add(log_entry)

        db.commit()
        logger.info(
            "Notification dispatch: alert=%s targeted=%d",
            alert.alert_id,
            len(targeted_users),
        )
        return NotificationStatus.SENT

    except Exception as exc:
        # Roll back only the notification inserts, not the alert itself.
        db.rollback()
        logger.error(
            "Notification dispatch failed for alert=%s: %s",
            alert.alert_id,
            exc,
        )
        return NotificationStatus.FAILED


def _get_targeted_users(db: Session, zones: list[str]) -> list[User]:
    """
    Return all student and faculty users whose zone is in the alert's zones list,
    or all students/faculty if the alert targets "campus-wide".
    """
    query = db.query(User).filter(User.role.in_([Role.STUDENT, Role.FACULTY]))

    if "campus-wide" in zones:
        return query.all()

    return query.filter(User.zone.in_(zones)).all()
