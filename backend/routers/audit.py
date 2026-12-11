"""
Audit log router (admin-only read access).
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from dependencies import get_db, require_admin
from models.audit import AuditLog
from models.user import User
from schemas.audit import AuditLogEntry, AuditLogList

router = APIRouter(prefix="/audit", tags=["Audit"])


@router.get("", response_model=AuditLogList)
def get_audit_log(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Admin only. Returns the audit log (paginated).
    Rows are immutable and ordered by timestamp desc.
    """
    total = db.query(AuditLog).count()
    entries_orm = (
        db.query(AuditLog)
        .order_by(AuditLog.timestamp.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    items = [
        AuditLogEntry(
            log_id=e.log_id,
            actor_user_id=e.actor.user_id,
            action=e.action,
            alert_id=e.alert_id,
            detail=e.detail,
            timestamp=e.timestamp,
        )
        for e in entries_orm
    ]

    return AuditLogList(total=total, items=items)
