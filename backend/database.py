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


# â”€â”€ Engine â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},  # required for SQLite + FastAPI
    echo=False,  # set True to log all SQL during debugging
)


# â”€â”€ Foreign-key enforcement â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
@event.listens_for(engine, "connect")
def _enable_foreign_keys(dbapi_connection, connection_record):
    """
    SQLite disables FK constraints by default and the setting is per-connection.
    This listener fires on every new connection so the pragma is always active.
    """
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys = ON")
    cursor.close()


# â”€â”€ Session factory â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,  # explicit commit required; rollback on exception
    autoflush=False,   # flush only when commit or explicit flush is called
)


# â”€â”€ Declarative base â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
class Base(DeclarativeBase):
    """All ORM models inherit from this base."""
    pass


# â”€â”€ Utility â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
def create_all_tables() -> None:
    """Create all tables that have been imported and registered with Base."""
    Base.metadata.create_all(bind=engine)


def run_startup_migrations() -> None:
    """
    Apply idempotent ALTER TABLE migrations for columns added after initial
    table creation. Each step checks PRAGMA table_info before executing.
    Safe to run on every startup â€” skips steps that are already applied.
    """
    with engine.connect() as conn:
        # â”€â”€ users.department â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        user_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(users)"))]
        if "department" not in user_cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN department VARCHAR"))
            conn.commit()

        # â”€â”€ users.is_active â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        user_cols2 = [row[1] for row in conn.execute(text("PRAGMA table_info(users)"))]
        if "is_active" not in user_cols2:
            conn.execute(text("ALTER TABLE users ADD COLUMN is_active VARCHAR NOT NULL DEFAULT 'true'"))
            conn.commit()

        # â”€â”€ users.team / team_specialization / availability â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        user_cols3 = [row[1] for row in conn.execute(text("PRAGMA table_info(users)"))]
        if "team" not in user_cols3:
            conn.execute(text("ALTER TABLE users ADD COLUMN team VARCHAR"))
            conn.commit()
        user_cols4 = [row[1] for row in conn.execute(text("PRAGMA table_info(users)"))]
        if "team_specialization" not in user_cols4:
            conn.execute(text("ALTER TABLE users ADD COLUMN team_specialization VARCHAR"))
            conn.commit()
        user_cols5 = [row[1] for row in conn.execute(text("PRAGMA table_info(users)"))]
        if "availability" not in user_cols5:
            conn.execute(text("ALTER TABLE users ADD COLUMN availability VARCHAR DEFAULT 'available'"))
            conn.commit()

        # ── alerts.source_report_id ───────────────────────────────────────────
        alert_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(alerts)"))]
        if "source_report_id" not in alert_cols:
            conn.execute(text("ALTER TABLE alerts ADD COLUMN source_report_id VARCHAR"))
            conn.commit()