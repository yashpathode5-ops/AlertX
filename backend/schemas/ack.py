"""
Acknowledgement schemas.
"""

from pydantic import BaseModel
from datetime import datetime


class AckResponse(BaseModel):
    alert_id: str
    already_acknowledged: bool
    acked_at: datetime

    class Config:
        from_attributes = True


class StatsResponse(BaseModel):
    alert_id: str
    targeted: int
    acknowledged: int
    pending_user_ids: list[str]  # user_id strings of pending students
