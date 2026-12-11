"""
NotificationLog ORM model — local replacement for SNS.

Each row records that the system attempted to create a notification entry
for a targeted user. It does NOT mean the notification was delivered or viewed.
Only acknowledgements (Acknowledgement table) are confirmed receipt.

status="sent"  → the log row was written successfully
status="failed" → writing the log row itself failed (rare; handled gracefully)
"""

from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship

from database import Base


class NotificationChannel:
    IN_APP = "in_app"
    choices = ("in_app",)   # extended in future (email_log, webhook, …)


class NotificationStatus:
    SENT = "sent"
    FAILED = "failed"
    choices = ("sent", "failed")


class NotificationLog(Base):
    __tablename__ = "notification_log"

    id = Column(Integer, primary_key=True, autoincrement=True)
    alert_id = Column(Integer, ForeignKey("alerts.id"), nullable=False)
    channel = Column(String, nullable=False, default=NotificationChannel.IN_APP)
    # NULL = broadcast (no specific recipient)
    recipient_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    # JSON snapshot: {"alert_id": ..., "title": ..., "severity": ...}
    payload = Column(JSON, nullable=False, default=dict)
    status = Column(String, nullable=False, default=NotificationStatus.SENT)
    sent_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    alert = relationship("Alert", back_populates="notifications")
    recipient = relationship("User", back_populates="notifications")

    def __repr__(self) -> str:
        return f"<NotificationLog alert={self.alert_id} recipient={self.recipient_id} status={self.status}>"
