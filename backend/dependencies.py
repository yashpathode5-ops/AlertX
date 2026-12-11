"""
FastAPI dependency functions.

get_current_user:
  - Extracts the Bearer token from the Authorization header.
  - Decodes and validates the JWT (expiration enforced by python-jose).
  - Fetches the full User row from SQLite using ONLY the user_id from the token.
  - Role and zone come from the database, never from the JWT payload.

require_admin / require_student:
  - Thin wrappers that call get_current_user and check the DB-sourced role.

get_db:
  - Yields a SQLAlchemy session and always closes it in the finally block.
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from database import SessionLocal
from models.user import User, Role
from services.auth_service import decode_access_token, get_user_by_id

_bearer = HTTPBearer(auto_error=True)


# ── Database session ───────────────────────────────────────────────────────────

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── Authentication ─────────────────────────────────────────────────────────────

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
    db: Session = Depends(get_db),
) -> User:
    """
    Decode the JWT, then re-fetch the user from SQLite.
    Role and zone are always DB-sourced; stale JWT claims are ignored.
    Raises HTTP 401 for any auth failure.
    """
    try:
        user_id = decode_access_token(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


# ── Role guards ────────────────────────────────────────────────────────────────

def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin role required",
        )
    return current_user


def require_student(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != Role.STUDENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student role required",
        )
    return current_user
