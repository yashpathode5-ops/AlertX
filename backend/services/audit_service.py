"""
Audit service — writes an immutable log entry for every admin state change.
Called from other services, never from routers directly.
"""

import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from models.audit import AuditLog


def write_audit(
    db: Session,
    actor_id: int,
    action: str,
    alert_id: str | None = None,
    detail: dict[str, Any] | None = None,
) -> AuditLog:
    """
    Insert one audit row. Caller is responsible for the surrounding transaction.
    Raises on DB error (which will roll back the calling transaction).
    """
    entry = AuditLog(
        log_id=f"l-{uuid.uuid4().hex[:12]}",
        actor_id=actor_id,
        action=action,
        alert_id=alert_id,
        detail=detail,
        timestamp=datetime.now(timezone.utc),
    )
    db.add(entry)
    return entry
