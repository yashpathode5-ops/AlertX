"""
Authentication service.

Security guarantees:
- Passwords hashed with Argon2 (argon2-cffi).
- JWTs signed with HS256; exp claim validated on every decode.
- JWT contains only sub (user_id) — role and zone are NEVER stored in the
  token and are ALWAYS re-fetched from SQLite on each authenticated request.
- Public registration hard-codes role="student"; admin accounts are created
  only via admin-authenticated route or seeding.
"""

import uuid
from datetime import datetime, timedelta, timezone

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
from jose import jwt, JWTError
from sqlalchemy.orm import Session

from config import settings
from models.user import User, Role

_ph = PasswordHasher()


# ── Password helpers ───────────────────────────────────────────────────────────

def hash_password(plain: str) -> str:
    return _ph.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return _ph.verify(hashed, plain)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


# ── JWT helpers ────────────────────────────────────────────────────────────────

def create_access_token(user_id: str) -> str:
    """
    Issue a JWT containing only the user_id (sub) and expiry.
    Role and zone are intentionally excluded — they are always read from the DB.
    """
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    payload = {"sub": user_id, "exp": expire}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> str:
    """
    Decode and validate the JWT. Returns user_id (sub) on success.
    Raises ValueError with a human-readable message on any failure (expired,
    tampered, missing sub, etc.).
    """
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )
    except JWTError as exc:
        raise ValueError(f"Invalid or expired token: {exc}") from exc

    user_id: str | None = payload.get("sub")
    if not user_id:
        raise ValueError("Token missing sub claim")
    return user_id


# ── User operations ────────────────────────────────────────────────────────────

def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email.lower()).first()


def get_user_by_id(db: Session, user_id: str) -> User | None:
    return db.query(User).filter(User.user_id == user_id).first()


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    """Return the User if credentials are valid, else None."""
    user = get_user_by_email(db, email)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


def register_student(db: Session, name: str, email: str, password: str, zone: str) -> User:
    """
    Create a new student account. Role is hard-coded to 'student'.
    Raises ValueError if the email is already taken or zone is invalid.
    """
    if zone not in settings.VALID_ZONES or zone == "campus-wide":
        raise ValueError(f"Invalid zone '{zone}'. Must be one of: {settings.VALID_ZONES[1:]}")

    if get_user_by_email(db, email):
        raise ValueError(f"Email '{email}' is already registered")

    user = User(
        user_id=f"u-{uuid.uuid4().hex[:8]}",
        name=name,
        email=email.lower(),
        hashed_password=hash_password(password),
        role=Role.STUDENT,   # hard-coded; never from client input
        zone=zone,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def register_admin(db: Session, name: str, email: str, password: str) -> User:
    """
    Create an admin account. Only callable from the admin-protected route
    or from seed.py. Role is hard-coded to 'admin'.
    """
    if get_user_by_email(db, email):
        raise ValueError(f"Email '{email}' is already registered")

    user = User(
        user_id=f"u-{uuid.uuid4().hex[:8]}",
        name=name,
        email=email.lower(),
        hashed_password=hash_password(password),
        role=Role.ADMIN,   # hard-coded
        zone=None,          # admins have no zone
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def register_faculty(
    db: Session, name: str, email: str, password: str, zone: str, department: str
) -> User:
    """
    Create a faculty account. Role is hard-coded to 'faculty'.
    Faculty have a zone (their primary building) and a department.
    Only callable from the admin-protected /auth/register-faculty route.
    """
    if zone not in settings.VALID_ZONES or zone == "campus-wide":
        raise ValueError(f"Invalid zone '{zone}'. Must be one of: {settings.VALID_ZONES[1:]}")

    if not department or not department.strip():
        raise ValueError("Department is required for faculty accounts.")

    if get_user_by_email(db, email):
        raise ValueError(f"Email '{email}' is already registered")

    user = User(
        user_id=f"u-{uuid.uuid4().hex[:8]}",
        name=name,
        email=email.lower(),
        hashed_password=hash_password(password),
        role=Role.FACULTY,   # hard-coded
        zone=zone,
        department=department.strip(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def register_responder(
    db: Session, name: str, email: str, password: str, team: str, team_specialization: str
) -> User:
    """
    Create a responder account. Role is hard-coded to 'responder'.
    Responders belong to a team (e.g. 'fire_team') and have a specialization.
    Only callable from the admin-protected /auth/register-responder route.
    """
    if not team or not team.strip():
        raise ValueError("Team name is required for responder accounts.")
    if not team_specialization or not team_specialization.strip():
        raise ValueError("Team specialization is required for responder accounts.")

    if get_user_by_email(db, email):
        raise ValueError(f"Email '{email}' is already registered")

    user = User(
        user_id=f"u-{uuid.uuid4().hex[:8]}",
        name=name,
        email=email.lower(),
        hashed_password=hash_password(password),
        role=Role.RESPONDER,          # hard-coded
        zone=None,
        team=team.strip(),
        team_specialization=team_specialization.strip(),
        availability="available",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
