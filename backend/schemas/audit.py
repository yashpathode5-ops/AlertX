"""Audit log schemas — camelCase responses."""

from pydantic import BaseModel, alias_generators, ConfigDict
from datetime import datetime

_CAMEL = ConfigDict(
    alias_generator=alias_generators.to_camel,
    populate_by_name=True,
    from_attributes=True,
    serialize_by_alias=True,
)


class AuditLogEntry(BaseModel):
    model_config = _CAMEL
    log_id: str
    actor_user_id: str
    action: str
    alert_id: str | None
    detail: dict | None
    timestamp: datetime


class AuditLogList(BaseModel):
    model_config = _CAMEL
    total: int
    items: list[AuditLogEntry]
