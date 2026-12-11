"""
Authentication router: login, register, /me.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from dependencies import get_db, get_current_user, require_admin
from models.user import User
from schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserProfile
from services import auth_service
from services.audit_service import write_audit

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    """Public. Returns a JWT if credentials are valid."""
    user = auth_service.authenticate_user(db, payload.email, payload.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = auth_service.create_access_token(user.user_id)
    return TokenResponse(access_token=token)


@router.post("/register", response_model=UserProfile, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    """
    Public student registration. Role is hard-coded to 'student'.
    Admin accounts can ONLY be created via /auth/register-admin or seeding.
    """
    try:
        user = auth_service.register_student(
            db, payload.name, payload.email, payload.password, payload.zone
        )
        write_audit(db, actor_id=user.id, action="register_user", detail={"role": "student"})
        db.commit()
        return UserProfile.model_validate(user)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post(
    "/register-admin",
    response_model=UserProfile,
    status_code=status.HTTP_201_CREATED,
)
def register_admin(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Admin-only. Creates a new admin account.
    Public registration can NEVER create admin accounts.
    """
    try:
        user = auth_service.register_admin(db, payload.name, payload.email, payload.password)
        write_audit(
            db, actor_id=admin.id, action="register_user", detail={"role": "admin", "created_user": user.user_id}
        )
        db.commit()
        return UserProfile.model_validate(user)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.get("/me", response_model=UserProfile)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the current user's profile. Role and zone are from the DB, not JWT."""
    return UserProfile.model_validate(current_user)
