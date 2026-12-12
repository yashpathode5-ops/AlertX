"""Report request/response schemas — camelCase responses, snake_case requests."""

from typing import Optional
from pydantic import BaseModel, Field, alias_generators, ConfigDict
from datetime import datetime

_CAMEL = ConfigDict(
    alias_generator=alias_generators.to_camel,
    populate_by_name=True,
    from_attributes=True,
    serialize_by_alias=True,
)


class ReportCreate(BaseModel):
    incident_type: str
    zone: str = Field(..., min_length=1)
    description: str = Field(..., min_length=10)
    contact: Optional[str] = None
    photo_data_url: Optional[str] = None


class ReportStatusUpdate(BaseModel):
    status: str
    admin_note: Optional[str] = None


class ClarificationResponse(BaseModel):
    response: str = Field(..., min_length=1)


class PublishAlertPayload(BaseModel):
    """Fields admin can override when publishing. All optional — defaults from report."""
    title: Optional[str] = None
    message: Optional[str] = None
    instructions: Optional[str] = None
    severity: Optional[str] = None
    incident_type: Optional[str] = None
    zones: Optional[list[str]] = None


class ReportListItem(BaseModel):
    model_config = _CAMEL
    report_id: str
    incident_type: str
    zone: str
    status: str
    admin_note: Optional[str]
    published_alert_id: Optional[str]
    submitter_name: str
    created_at: datetime
    updated_at: datetime


class ReportResponse(BaseModel):
    model_config = _CAMEL
    report_id: str
    incident_type: str
    zone: str
    description: str
    contact: Optional[str]
    photo_data_url: Optional[str]
    status: str
    admin_note: Optional[str]
    clarification_history: list[dict]
    published_alert_id: Optional[str]
    submitter_name: str
    reviewer_name: Optional[str]
    created_at: datetime
    updated_at: datetime
