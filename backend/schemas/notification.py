"""
Notification log schemas.
"""

from pydantic import BaseModel
from datetime import datetime


class NotificationResponse(BaseModel):
    id: int
    alert_id: str
    channel: str
    recipient_user_id: str | None
    status: str
    sent_at: datetime

    class Config:
        from_attributes = True
