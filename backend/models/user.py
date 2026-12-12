"""
User ORM model.

Role is stored in the database and re-fetched on every authenticated request.
The JWT claim is used only to look up the user; role/zone are NEVER trusted
from the token payload itself.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship

from database import Base


class Role:
    ADMIN     = "admin"
    STUDENT   = "student"
    FACULTY   = "faculty"
    RESPONDER = "responder"
    choices   = ("admin", "student", "faculty", "responder")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    role = Column(SAEnum(*Role.choices, name="role_enum"), nullable=False)
    # NULL for admin accounts; zone for student/faculty
    zone = Column(String, nullable=True)
    # Department name — set for faculty accounts; NULL for admin/student
    department = Column(String, nullable=True)
    # Response team — set for responder accounts; NULL for other roles
    team = Column(String, nullable=True)
    # Team specialization — e.g. "fire", "medical", "security", "disaster"
    team_specialization = Column(String, nullable=True)
    # Availability status for responders — "available" | "busy" | "off_duty"
    availability = Column(String, nullable=True, default="available")
    # Account active flag — False means login is blocked
    is_active = Column(String, nullable=False, default="true")  # stored as string for SQLite ALTER TABLE compat
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    created_alerts = relationship("Alert", back_populates="creator", foreign_keys="Alert.created_by")
    acknowledgements = relationship("Acknowledgement", back_populates="user")
    audit_entries = relationship("AuditLog", back_populates="actor")
    notifications = relationship("NotificationLog", back_populates="recipient")

    def __repr__(self) -> str:
        return f"<User {self.user_id} role={self.role}>"
