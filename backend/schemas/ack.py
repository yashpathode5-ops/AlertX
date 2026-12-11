"""Acknowledgement schemas — camelCase responses."""

from pydantic import BaseModel, alias_generators, ConfigDict
from datetime import datetime

_CAMEL = ConfigDict(
    alias_generator=alias_generators.to_camel,
    populate_by_name=True,
    from_attributes=True,
    serialize_by_alias=True,
)


class AckResponse(BaseModel):
    model_config = _CAMEL
    alert_id: str
    already_acknowledged: bool
    acked_at: datetime


class StatsResponse(BaseModel):
    model_config = _CAMEL
    alert_id: str
    targeted: int
    acknowledged: int
    acknowledged_names: list[str]   # e.g. ["Asha Patel", "Rajan Singh"]
    pending_names: list[str]        # e.g. ["Vikram Joshi", "Meena Kapoor"]
