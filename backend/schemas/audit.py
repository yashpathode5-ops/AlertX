"""
Audit log schemas.
"""

from pydantic import BaseModel
from datetime import datetime


class AuditLogEntry(BaseModel):
    log_id: str
    actor_user_id: str
    action: str
    alert_id: str | None
    detail: dict | None
    timestamp: datetime

    class Config:
        from_attributes = True


class AuditLogList(BaseModel):
    total: int
    items: list[AuditLogEntry]
