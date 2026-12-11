"""
Notification log router (admin read-only).

IMPORTANT: Notification log records mean the system wrote a log entry.
They do NOT mean the student was delivered or viewed the alert.
Acknowledgements are the only confirmed receipt.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from dependencies import get_db, require_admin
from models.notification import NotificationLog
from models.user import User
from schemas.notification import NotificationResponse

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("", response_model=list[NotificationResponse])
def get_notifications(
    alert_id: str | None = Query(None),
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Admin only. Lists notification log entries.
    status='sent' means a log row was written, NOT that the student saw the alert.
    """
    query = db.query(NotificationLog)
    if alert_id:
        from models.alert import Alert
        alert = db.query(Alert).filter(Alert.alert_id == alert_id).first()
        if alert:
            query = query.filter(NotificationLog.alert_id == alert.id)
        else:
            return []

    entries = query.order_by(NotificationLog.sent_at.desc()).offset(offset).limit(limit).all()

    result = []
    for n in entries:
        result.append(
            NotificationResponse(
                id=n.id,
                alert_id=n.alert.alert_id,
                channel=n.channel,
                recipient_user_id=n.recipient.user_id if n.recipient else None,
                status=n.status,
                sent_at=n.sent_at,
            )
        )
    return result
