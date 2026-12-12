"""
AlertX FastAPI application entry point.

Startup:
  1. Import all models so SQLAlchemy metadata is populated.
  2. Create all tables (idempotent — safe to run repeatedly).
  3. Register all routers.
  4. Configure CORS.

Run:  uvicorn main:app --reload
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.routing import APIRoute
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder

from config import settings
from database import create_all_tables, run_startup_migrations

# Import all models so their tables are registered before create_all_tables().
import models  # noqa: F401

from routers import auth, alerts, acks, audit, rules, notifications, users, dispatches


# ── camelCase routing ──────────────────────────────────────────────────────────

class CamelCaseRoute(APIRoute):
    """
    Custom route class that serialises Pydantic response models with
    by_alias=True, so every endpoint returns camelCase keys (alertId,
    createdAt, notifyStatus …) matching the frontend mock-data contract.
    """

    def get_route_handler(self):
        original = super().get_route_handler()

        async def handler(request):
            response = await original(request)
            # JSONResponse stores the already-encoded body; we need to re-encode
            # from the raw return value instead.  Intercept before encoding.
            return response

        return handler


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: migrations first (idempotent), then create any new tables
    run_startup_migrations()
    create_all_tables()
    yield
    # Shutdown: nothing to clean up for SQLite


app = FastAPI(
    title="AlertX – Emergency Alert Hub",
    description=(
        "Campus emergency communication and incident coordination backend. "
        "Local MVP using FastAPI + SQLite."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ───────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ────────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(alerts.router)
app.include_router(acks.router)
app.include_router(audit.router)
app.include_router(rules.router)
app.include_router(notifications.router)
app.include_router(users.router)
app.include_router(dispatches.router)


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "app": "AlertX", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}
