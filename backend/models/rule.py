"""
ResponseRule ORM model — rules engine configuration table.

Rules are evaluated in ascending priority order. ALL matching rules are
collected and their teams/actions are merged with duplicates removed.
First-match-wins is NOT used.

Matching logic:
  - incident_type must match exactly.
  - severity: if NULL, matches any severity; otherwise must match exactly.
  - zone: if NULL, matches any zone; otherwise at least one alert zone must match.
  - is_active must be True.
"""

from sqlalchemy import Column, Integer, String, Boolean, JSON
from sqlalchemy.orm import relationship

from database import Base


class ResponseRule(Base):
    __tablename__ = "response_rules"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    incident_type = Column(String, nullable=False, index=True)
    # NULL = matches any severity
    severity = Column(String, nullable=True)
    # NULL = matches any zone
    zone = Column(String, nullable=True)
    # JSON list of team name strings
    teams = Column(JSON, nullable=False, default=list)
    # JSON list of action strings
    actions = Column(JSON, nullable=False, default=list)
    # Lower number = evaluated first (UI ordering only; all matches are collected)
    priority = Column(Integer, nullable=False, default=100)
    is_active = Column(Boolean, nullable=False, default=True)

    def __repr__(self) -> str:
        return f"<ResponseRule {self.id} type={self.incident_type} sev={self.severity}>"
