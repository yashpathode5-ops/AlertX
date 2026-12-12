"""
Dispatch ORM model.

A Dispatch record represents one team's assignment to one alert.
When the rules engine fires on alert creation, one Dispatch row is
created per dispatched team. Responders belonging to that team see
the assignment and can accept/decline/update it.

Status lifecycle:
  assigned → accepted → responding → arrived → in_progress → resolved
  assigned → declined (terminal, admin can re-dispatch)
  any_non_terminal → escalated (terminal, signals admin escalation needed)
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship

from database import Base


class DispatchStatus:
    ASSIGNED    = "assigned"
    ACCEPTED    = "accepted"
    RESPONDING  = "responding"
    ARRIVED     = "arrived"
    IN_PROGRESS = "in_progress"
    RESOLVED    = "resolved"
    DECLINED    = "declined"
    ESCALATED   = "escalated"

    choices = (
        "assigned", "accepted", "responding",
        "arrived", "in_progress", "resolved",
        "declined", "escalated",
    )

    # Statuses from which the responder can transition forward
    ACTIVE = {"assigned", "accepted", "responding", "arrived", "in_progress"}
    # Statuses that cannot be changed further
    TERMINAL = {"resolved", "declined", "escalated"}


class Dispatch(Base):
    __tablename__ = "dispatches"

    id          = Column(Integer, primary_key=True, autoincrement=True)
    dispatch_id = Column(String, unique=True, nullable=False, index=True)   # "d-{uuid4 hex[:8]}"

    # The alert this dispatch belongs to
    alert_id    = Column(Integer, ForeignKey("alerts.id"), nullable=False)

    # The team name string (matches ResponseRule.teams values, e.g. "fire_team")
    team_name   = Column(String, nullable=False)

    # Current lifecycle status
    status      = Column(String, nullable=False, default=DispatchStatus.ASSIGNED)

    # The responder who last acted on this dispatch (NULL until accepted)
    handled_by  = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Decline reason (required when status = declined)
    decline_reason = Column(Text, nullable=True)

    # Timeline of status updates: [{status, note, timestamp, responder_id}]
    status_history = Column(JSON, nullable=False, default=list)

    # Closure fields
    actions_taken    = Column(Text, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    photo_data_url   = Column(Text, nullable=True)   # base64, optional

    # Additional assistance / resource requests
    assistance_requests = Column(JSON, nullable=False, default=list)  # [{text, timestamp}]

    created_at  = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at  = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    alert       = relationship("Alert", back_populates="dispatches")
    handler     = relationship("User", foreign_keys=[handled_by])

    def __repr__(self) -> str:
        return f"<Dispatch {self.dispatch_id} team={self.team_name} status={self.status}>"
