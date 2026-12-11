"""
Acknowledgement ORM model.

The UNIQUE constraint on (alert_id, user_id) is the primary guard against
duplicate acknowledgements. The service layer also checks for an existing row
before inserting (idempotent — a second ack returns 200, not an error).
"""

from datetime import datetime, timezone

from sqlalchemy import Column, Integer, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship

from database import Base


class Acknowledgement(Base):
    __tablename__ = "acknowledgements"

    id = Column(Integer, primary_key=True, autoincrement=True)
    alert_id = Column(Integer, ForeignKey("alerts.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    acked_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    alert = relationship("Alert", back_populates="acknowledgements")
    user = relationship("User", back_populates="acknowledgements")

    __table_args__ = (
        UniqueConstraint("alert_id", "user_id", name="uq_ack_alert_user"),
    )

    def __repr__(self) -> str:
        return f"<Acknowledgement alert={self.alert_id} user={self.user_id}>"
