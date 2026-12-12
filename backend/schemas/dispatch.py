"""Dispatch request/response schemas — camelCase responses."""

from typing import Optional
from pydantic import BaseModel, Field, alias_generators, ConfigDict
from datetime import datetime

_CAMEL = ConfigDict(
    alias_generator=alias_generators.to_camel,
    populate_by_name=True,
    from_attributes=True,
    serialize_by_alias=True,
)


class DispatchResponse(BaseModel):
    model_config = _CAMEL
    dispatch_id: str
    alert_id: str           # the alert's string ID e.g. "a-001"
    alert_title: str
    alert_severity: str
    alert_zones: list[str]
    alert_incident_type: str
    alert_message: str
    alert_instructions: str
    team_name: str
    status: str
    decline_reason: Optional[str]
    status_history: list[dict]
    actions_taken: Optional[str]
    resolution_notes: Optional[str]
    assistance_requests: list[dict]
    handler_name: Optional[str]
    created_at: datetime
    updated_at: datetime


class DeclinePayload(BaseModel):
    reason: str = Field(..., min_length=1)


class StatusUpdatePayload(BaseModel):
    new_status: str
    note: str = ""


class ResolvePayload(BaseModel):
    actions_taken: str = Field(..., min_length=1)
    resolution_notes: str = ""
    photo_data_url: Optional[str] = None


class AssistanceRequestPayload(BaseModel):
    text: str = Field(..., min_length=1)


class AvailabilityPayload(BaseModel):
    availability: str   # available | busy | off_duty
