"""
Alert and AlertUpdate ORM models.

Alert lifecycle: Active â†’ Updated (when first update posted) â†’ Resolved.
Resolved is final: no further updates or acknowledgements are accepted.

incident_type is a required field â€” it drives the rules engine.
dispatched_teams / dispatched_actions store the merged, deduplicated output
of all matched response rules.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Column, Integer, String, Text, DateTime,
    Enum as SAEnum, JSON, ForeignKey,
)
from sqlalchemy.orm import relationship

from database import Base


class Severity:
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    INFORMATIONAL = "Informational"
    choices = ("Critical", "High", "Medium", "Informational")


class AlertStatus:
    ACTIVE = "Active"
    UPDATED = "Updated"
    RESOLVED = "Resolved"
    choices = ("Active", "Updated", "Resolved")


class NotifyStatus:
    PENDING = "pending"
    SENT = "sent"
    FAILED = "failed"
    choices = ("pending", "sent", "failed")


class IncidentType:
    FIRE = "fire"
    MEDICAL = "medical"
    SECURITY = "security"
    WEATHER = "weather"
    EVACUATION = "evacuation"
    INFRASTRUCTURE = "infrastructure"
    choices = ("fire", "medical", "security", "weather", "evacuation", "infrastructure")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    alert_id = Column(String, unique=True, nullable=False, index=True)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    instructions = Column(Text, nullable=False)
    severity = Column(SAEnum(*Severity.choices, name="severity_enum"), nullable=False)
    incident_type = Column(SAEnum(*IncidentType.choices, name="incident_type_enum"), nullable=False)
    # JSON list of zone strings, e.g. ["lab-block"] or ["campus-wide"]
    zones = Column(JSON, nullable=False, default=list)
    status = Column(
        SAEnum(*AlertStatus.choices, name="alert_status_enum"),
        nullable=False,
        default=AlertStatus.ACTIVE,
    )
    notify_status = Column(
        SAEnum(*NotifyStatus.choices, name="notify_status_enum"),
        nullable=False,
        default=NotifyStatus.PENDING,
    )
    # Merged output from all matched response rules (deduplicated)
    dispatched_teams = Column(JSON, nullable=False, default=list)
    dispatched_actions = Column(JSON, nullable=False, default=list)

    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    resolved_at = Column(DateTime, nullable=True)
    # FK to incident_reports.report_id — set when this alert was published from a report
    source_report_id = Column(String, nullable=True)

    # Relationships
    creator = relationship("User", back_populates="created_alerts", foreign_keys=[created_by])
    updates = relationship("AlertUpdate", back_populates="alert", order_by="AlertUpdate.created_at")
    acknowledgements = relationship("Acknowledgement", back_populates="alert")
    notifications = relationship("NotificationLog", back_populates="alert")
    dispatches = relationship("Dispatch", back_populates="alert")

    def __repr__(self) -> str:
        return f"<Alert {self.alert_id} status={self.status}>"


class AlertUpdate(Base):
    """One row per incident timeline entry."""

    __tablename__ = "alert_updates"

    id = Column(Integer, primary_key=True, autoincrement=True)
    alert_id = Column(Integer, ForeignKey("alerts.id"), nullable=False)
    message = Column(Text, nullable=False)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    alert = relationship("Alert", back_populates="updates")
    author = relationship("User", foreign_keys=[created_by])

    def __repr__(self) -> str:
        return f"<AlertUpdate alert_id={self.alert_id}>"
