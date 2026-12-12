"""
Users management router — admin-only.

Provides listing, filtering, activating/deactivating and role display for
all user accounts. Password resets and full profile edits are out of scope.
Admins cannot demote or promote themselves (prevents lockout).
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict, alias_generators

from dependencies import get_db, require_admin
from models.user import User, Role
from services.audit_service import write_audit

router = APIRouter(prefix="/users", tags=["User Management"])

_CAMEL = ConfigDict(
    alias_generator=alias_generators.to_camel,
    populate_by_name=True,
    from_attributes=True,
    serialize_by_alias=True,
)


# ── Response schema ────────────────────────────────────────────────────────────

class UserSummary(BaseModel):
    model_config = _CAMEL
    user_id: str
    name: str
    email: str
    role: str
    zone: Optional[str]
    department: Optional[str]
    is_active: str
    created_at: str

    @classmethod
    def from_orm_user(cls, u: User) -> "UserSummary":
        return cls(
            user_id=u.user_id,
            name=u.name,
            email=u.email,
            role=u.role,
            zone=u.zone,
            department=u.department,
            is_active=str(u.is_active) if u.is_active is not None else "true",
            created_at=u.created_at.isoformat(),
        )


class ActivationPayload(BaseModel):
    is_active: bool


# ── Endpoints ──────────────────────────────────────────────────────────────────

@router.get("", response_model=list[UserSummary])
def list_users(
    role: Optional[str] = Query(None, description="Filter by role: admin|student|faculty"),
    is_active: Optional[str] = Query(None, description="Filter by active status: true|false"),
    search: Optional[str] = Query(None, description="Search by name or email substring"),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. List all users with optional role, status and search filters."""
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    users = query.order_by(User.created_at.desc()).all()

    result = []
    for u in users:
        u_active = str(u.is_active).lower() if u.is_active is not None else "true"
        if is_active is not None and u_active != is_active.lower():
            continue
        if search:
            term = search.lower()
            if term not in u.name.lower() and term not in u.email.lower():
                continue
        result.append(UserSummary.from_orm_user(u))
    return result


@router.get("/{user_id}", response_model=UserSummary)
def get_user(
    user_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only. Get a single user by user_id."""
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return UserSummary.from_orm_user(user)


@router.patch("/{user_id}/activation", response_model=UserSummary)
def set_activation(
    user_id: str,
    payload: ActivationPayload,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Admin only. Activate or deactivate a user account.
    An admin cannot deactivate their own account to prevent lockout.
    """
    if user_id == admin.user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own account.",
        )
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    user.is_active = "true" if payload.is_active else "false"
    action = "activate_user" if payload.is_active else "deactivate_user"
    write_audit(
        db,
        actor_id=admin.id,
        action=action,
        detail={"target_user": user_id, "role": user.role},
    )
    db.commit()
    db.refresh(user)
    return UserSummary.from_orm_user(user)
