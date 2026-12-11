"""Notification log schemas — camelCase responses."""

from pydantic import BaseModel, alias_generators, ConfigDict
from datetime import datetime

_CAMEL = ConfigDict(
    alias_generator=alias_generators.to_camel,
    populate_by_name=True,
    from_attributes=True,
    serialize_by_alias=True,
)


class NotificationResponse(BaseModel):
    model_config = _CAMEL
    id: int
    alert_id: str
    channel: str
    recipient_user_id: str | None
    status: str
    sent_at: datetime
