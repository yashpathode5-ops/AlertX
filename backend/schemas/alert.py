"""
Alert request/response schemas.
"""

from pydantic import BaseModel, Field
from datetime import datetime


class AlertCreate(BaseModel):
    title: str = Field(..., min_length=1)
    message: str = Field(..., min_length=1)
    instructions: str = Field(..., min_length=1)
    severity: str  # validated against Severity.choices
    incident_type: str  # required; validated against IncidentType.choices
    zones: list[str] = Field(..., min_length=1)  # validated against VALID_ZONES


class UpdateCreate(BaseModel):
    message: str = Field(..., min_length=1)


class AlertListItem(BaseModel):
    alert_id: str
    title: str
    severity: str
    incident_type: str
    zones: list[str]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class AlertUpdateResponse(BaseModel):
    message: str
    created_at: datetime
    created_by: str  # user_id of author

    class Config:
        from_attributes = True


class AlertResponse(BaseModel):
    alert_id: str
    title: str
    message: str
    instructions: str
    severity: str
    incident_type: str
    zones: list[str]
    status: str
    notify_status: str
    dispatched_teams: list[str]
    dispatched_actions: list[str]
    created_at: datetime
    resolved_at: datetime | None
    updates: list[AlertUpdateResponse]

    class Config:
        from_attributes = True
