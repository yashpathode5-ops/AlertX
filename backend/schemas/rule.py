"""Response rules schemas — camelCase responses, snake_case requests."""

from pydantic import BaseModel, Field, alias_generators, ConfigDict

_CAMEL = ConfigDict(
    alias_generator=alias_generators.to_camel,
    populate_by_name=True,
    from_attributes=True,
    serialize_by_alias=True,
)


class RuleCreate(BaseModel):
    name: str = Field(..., min_length=1)
    incident_type: str
    severity: str | None = None
    zone: str | None = None
    teams: list[str] = Field(default_factory=list)
    actions: list[str] = Field(default_factory=list)
    priority: int = 100
    is_active: bool = True


class RuleUpdate(BaseModel):
    name: str | None = None
    incident_type: str | None = None
    severity: str | None = None
    zone: str | None = None
    teams: list[str] | None = None
    actions: list[str] | None = None
    priority: int | None = None
    is_active: bool | None = None


class RuleResponse(BaseModel):
    model_config = _CAMEL
    id: int
    name: str
    incident_type: str
    severity: str | None
    zone: str | None
    teams: list[str]
    actions: list[str]
    priority: int
    is_active: bool


class RuleEvaluationResult(BaseModel):
    model_config = _CAMEL
    incident_type: str
    severity: str
    zones: list[str]
    matched_rule_ids: list[int]
    dispatched_teams: list[str]
    dispatched_actions: list[str]
