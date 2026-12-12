"""
IncidentReport ORM model.

A student or faculty member submits a report when they observe a campus emergency.
The admin reviews it and can verify, reject, or request clarification.
Once verified, the admin can publish it as an official Alert.

Lifecycle:
  submitted -> verified -> (published via Alert.source_report_id being set)
  submitted -> rejected                          (terminal)
  submitted -> clarification_requested -> submitted (student responds)

The link to the official alert is tracked via published_alert_id on this model,
and via source_report_id on the Alert model — both are set together on publish.
This creates the shared incident thread across all four roles.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship

from database import Base


class ReportStatus:
    SUBMITTED               = "submitted"
    CLARIFICATION_REQUESTED = "clarification_requested"
    VERIFIED                = "verified"
    REJECTED                = "rejected"
    choices = ("submitted", "clarification_requested", "verified", "rejected")


TERMINAL_REPORT_STATUSES = {"rejected"}

VALID_REPORT_TRANSITIONS: dict[str, set[str]] = {
    "submitted":               {"verified", "rejected", "clarification_requested"},
    "clarification_requested": {"submitted"},   # student responds -> back to submitted
    "verified":                set(),           # no further status transitions
    "rejected":                set(),           # terminal
}


class IncidentReport(Base):
    __tablename__ = "incident_reports"

    id          = Column(Integer, primary_key=True, autoincrement=True)
    report_id   = Column(String, unique=True, nullable=False, index=True)   # "r-{uuid4 hex[:8]}"

    incident_type = Column(String, nullable=False)
    zone          = Column(String, nullable=False)
    description   = Column(Text, nullable=False)
    contact       = Column(String, nullable=True)
    photo_data_url = Column(Text, nullable=True)

    status    = Column(String, nullable=False, default=ReportStatus.SUBMITTED)
    admin_note = Column(Text, nullable=True)

    # Clarification history: [{question, response, timestamp}]
    clarification_history = Column(JSON, nullable=False, default=list)

    # Set to the alert_id string when published as an official alert
    published_alert_id = Column(String, nullable=True)

    reviewed_by  = Column(Integer, ForeignKey("users.id"), nullable=True)
    submitted_by = Column(Integer, ForeignKey("users.id"), nullable=False)

    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    submitter = relationship("User", foreign_keys=[submitted_by])
    reviewer  = relationship("User", foreign_keys=[reviewed_by])

    def __repr__(self) -> str:
        return f"<IncidentReport {self.report_id} status={self.status}>"
