"""
Alert request/response schemas.

Response schemas use ConfigDict(serialize_by_alias=True) so jsonable_encoder
(used by FastAPI internally) outputs camelCase — matching the frontend mock contract.
"""

from pydantic import BaseModel, Field, alias_generators, ConfigDict
from datetime import datetime


# ── Shared camelCase config ────────────────────────────────────────────────────

_CAMEL = ConfigDict(
    alias_generator=alias_generators.to_camel,
    populate_by_name=True,
    from_attributes=True,
    serialize_by_alias=True,
)


# ── Request schemas (snake_case input) ────────────────────────────────────────

class AlertCreate(BaseModel):
    title: str = Field(..., min_length=1)
    message: str = Field(..., min_length=1)
    instructions: str = Field(..., min_length=1)
    severity: str
    incident_type: str
    zones: list[str] = Field(..., min_length=1)


class UpdateCreate(BaseModel):
    message: str = Field(..., min_length=1)


# ── Response schemas (camelCase output) ───────────────────────────────────────

class AlertListItem(BaseModel):
    model_config = _CAMEL
    alert_id: str
    title: str
    severity: str
    incident_type: str
    zones: list[str]
    status: str
    created_at: datetime


class AlertUpdateResponse(BaseModel):
    model_config = _CAMEL
    message: str
    created_at: datetime
    created_by: str


class AlertResponse(BaseModel):
    model_config = _CAMEL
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
