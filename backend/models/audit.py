"""
AuditLog ORM model.

Every admin state-changing action (create_alert, add_update, resolve_alert,
register_user) writes one row here. Rows are never deleted or modified.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship

from database import Base


class AuditLog(Base):
    __tablename__ = "audit_log"

    id = Column(Integer, primary_key=True, autoincrement=True)
    log_id = Column(String, unique=True, nullable=False, index=True)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    # Human-readable action key, e.g. "create_alert", "resolve_alert"
    action = Column(String, nullable=False)
    # alert_id string (e.g. "a-1001") — stored as string for portability
    alert_id = Column(String, nullable=True)
    # Optional JSON blob for extra context
    detail = Column(JSON, nullable=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    actor = relationship("User", back_populates="audit_entries")

    def __repr__(self) -> str:
        return f"<AuditLog {self.log_id} action={self.action}>"
