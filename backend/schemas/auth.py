"""Authentication request/response schemas."""

from pydantic import BaseModel, Field, field_validator, alias_generators, ConfigDict
import re

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

_CAMEL = ConfigDict(
    alias_generator=alias_generators.to_camel,
    populate_by_name=True,
    from_attributes=True,
    serialize_by_alias=True,
)


def _validate_email(v: str) -> str:
    v = v.strip().lower()
    if not _EMAIL_RE.match(v):
        raise ValueError("Invalid email address")
    return v


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=1)

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return _validate_email(v)


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1)
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=8)
    zone: str | None = None
    department: str | None = None
    team: str | None = None
    team_specialization: str | None = None

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return _validate_email(v)


class TokenResponse(BaseModel):
    """Standard OAuth2 shape — stays snake_case."""
    access_token: str
    token_type: str = "bearer"


class UserProfile(BaseModel):
    model_config = _CAMEL
    user_id: str
    name: str
    email: str
    role: str
    zone: str | None
    department: str | None = None
    team: str | None = None
    team_specialization: str | None = None
    availability: str | None = None
