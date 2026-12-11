"""
SQLAlchemy engine and session factory for SQLite.

Security requirements implemented here:
- Foreign-key enforcement: SQLite does not enforce FK constraints by default.
  We enable PRAGMA foreign_keys = ON via a connection-level event listener so
  every session respects referential integrity without any caller needing to
  remember to set it.
- Session management: sessions are created per request and always closed in
  a `finally` block (see get_db dependency in dependencies.py). The engine
  uses check_same_thread=False which is required for SQLite under FastAPI's
  async request handling; SQLAlchemy's connection pool handles thread safety.
"""

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from config import settings


# ── Engine ────────────────────────────────────────────────────────────────────
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},  # required for SQLite + FastAPI
    echo=False,  # set True to log all SQL during debugging
)


# ── Foreign-key enforcement ───────────────────────────────────────────────────
@event.listens_for(engine, "connect")
def _enable_foreign_keys(dbapi_connection, connection_record):
    """
    SQLite disables FK constraints by default and the setting is per-connection.
    This listener fires on every new connection so the pragma is always active.
    """
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys = ON")
    cursor.close()


# ── Session factory ───────────────────────────────────────────────────────────
SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,  # explicit commit required; rollback on exception
    autoflush=False,   # flush only when commit or explicit flush is called
)


# ── Declarative base ──────────────────────────────────────────────────────────
class Base(DeclarativeBase):
    """All ORM models inherit from this base."""
    pass


# ── Utility ───────────────────────────────────────────────────────────────────
def create_all_tables() -> None:
    """Create all tables that have been imported and registered with Base."""
    Base.metadata.create_all(bind=engine)
