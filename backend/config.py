"""
Application configuration loaded from environment variables / .env file.
All runtime settings are accessed through the `settings` singleton.
Nothing here reads from request data — values come from the process environment only.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator
from typing import List


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ------------------------------------------------------------------ JWT
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # ------------------------------------------------------------------ DB
    DATABASE_URL: str = "sqlite:///./alertx.db"

    # ------------------------------------------------------------------ CORS
    # Stored as a single comma-separated string in .env; parsed into a list here.
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:5174,http://localhost:3000"

    @property
    def allowed_origins_list(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]

    # ------------------------------------------------------------------ Zones
    # Fixed zone list; never driven by client input.
    VALID_ZONES: List[str] = [
        "campus-wide",
        "lab-block",
        "library",
        "hostel-a",
        "admin-block",
    ]

    # ------------------------------------------------------------------ Roles
    VALID_ROLES: List[str] = ["admin", "student", "faculty", "responder"]

    # ------------------------------------------------------------------ Incident types
    VALID_INCIDENT_TYPES: List[str] = [
        "fire",
        "medical",
        "security",
        "weather",
        "evacuation",
        "infrastructure",
    ]


# Single shared instance imported everywhere.
settings = Settings()
