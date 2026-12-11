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
    ADMIN = "admin"
    STUDENT = "student"
    choices = ("admin", "student")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    role = Column(SAEnum(*Role.choices, name="role_enum"), nullable=False)
    # NULL for admin accounts; required for student accounts
    zone = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    created_alerts = relationship("Alert", back_populates="creator", foreign_keys="Alert.created_by")
    acknowledgements = relationship("Acknowledgement", back_populates="user")
    audit_entries = relationship("AuditLog", back_populates="actor")
    notifications = relationship("NotificationLog", back_populates="recipient")

    def __repr__(self) -> str:
        return f"<User {self.user_id} role={self.role}>"
