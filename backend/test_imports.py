"""
Import verification and unit tests.
Run with:  python test_imports.py
All checks print PASS or FAIL — no external test runner needed.
"""

import sys
import os
import traceback

os.chdir(os.path.dirname(__file__))
sys.path.insert(0, os.path.dirname(__file__))

results = []

def check(label, fn):
    try:
        fn()
        print(f"  PASS  {label}")
        results.append((label, True, None))
    except Exception as e:
        print(f"  FAIL  {label}: {e}")
        traceback.print_exc()
        results.append((label, False, str(e)))


# ── Dependency imports ─────────────────────────────────────────────────────────
print("\n=== Dependency imports ===")
check("fastapi",           lambda: __import__("fastapi"))
check("uvicorn",           lambda: __import__("uvicorn"))
check("sqlalchemy",        lambda: __import__("sqlalchemy"))
check("pydantic",          lambda: __import__("pydantic"))
check("pydantic_settings", lambda: __import__("pydantic_settings"))
check("jose",              lambda: __import__("jose"))
check("argon2",            lambda: __import__("argon2"))
check("multipart",         lambda: __import__("multipart"))

# ── Application imports ────────────────────────────────────────────────────────
print("\n=== Application imports ===")
check("config",            lambda: __import__("config"))
check("database",          lambda: __import__("database"))
check("models",            lambda: __import__("models"))
check("schemas",           lambda: __import__("schemas"))
check("dependencies",      lambda: __import__("dependencies"))
check("services.auth_service",         lambda: __import__("services.auth_service"))
check("services.audit_service",        lambda: __import__("services.audit_service"))
check("services.rules_service",        lambda: __import__("services.rules_service"))
check("services.notification_service", lambda: __import__("services.notification_service"))
check("services.alert_service",        lambda: __import__("services.alert_service"))
check("services.ack_service",          lambda: __import__("services.ack_service"))
check("routers.auth",          lambda: __import__("routers.auth"))
check("routers.alerts",        lambda: __import__("routers.alerts"))
check("routers.acks",          lambda: __import__("routers.acks"))
check("routers.audit",         lambda: __import__("routers.audit"))
check("routers.rules",         lambda: __import__("routers.rules"))
check("routers.notifications", lambda: __import__("routers.notifications"))
check("main",              lambda: __import__("main"))

# ── Unit tests ─────────────────────────────────────────────────────────────────
print("\n=== Unit tests ===")

def test_password_hash():
    from services.auth_service import hash_password, verify_password
    h = hash_password("secret123")
    assert verify_password("secret123", h), "verify should return True"
    assert not verify_password("wrong", h), "wrong password should return False"

def test_jwt_round_trip():
    from services.auth_service import create_access_token, decode_access_token
    token = create_access_token("u-test-123")
    user_id = decode_access_token(token)
    assert user_id == "u-test-123", f"Expected u-test-123, got {user_id}"

def test_jwt_expired():
    import time
    from datetime import timedelta
    from services import auth_service
    from unittest.mock import patch
    # Issue a token with 0-minute TTL
    from config import settings
    original = settings.ACCESS_TOKEN_EXPIRE_MINUTES
    settings.ACCESS_TOKEN_EXPIRE_MINUTES = 0
    token = auth_service.create_access_token("u-expired")
    settings.ACCESS_TOKEN_EXPIRE_MINUTES = original
    # Slight delay to ensure exp is in the past
    time.sleep(1)
    try:
        auth_service.decode_access_token(token)
        assert False, "Should have raised ValueError for expired token"
    except ValueError:
        pass  # expected

def test_rules_multi_match():
    """Rules engine returns merged deduplicated results from ALL matching rules."""
    from services.rules_service import evaluate_rules
    from models.rule import ResponseRule
    from database import SessionLocal, create_all_tables
    import models  # register tables

    create_all_tables()
    db = SessionLocal()
    try:
        # Clear existing rules for a clean test
        db.query(ResponseRule).delete()
        db.commit()

        db.add(ResponseRule(
            name="R1", incident_type="fire", severity="Critical", zone=None, priority=10,
            teams=["fire_team", "medical_team"], actions=["evacuate", "escalate"],
        ))
        db.add(ResponseRule(
            name="R2", incident_type="fire", severity=None, zone="lab-block", priority=20,
            teams=["fire_team", "security_team"], actions=["secure_lab_block"],
        ))
        db.commit()

        result = evaluate_rules(db, "fire", "Critical", ["lab-block"])

        assert len(result.matched_rule_ids) == 2, f"Expected 2 matches, got {len(result.matched_rule_ids)}"
        assert set(result.dispatched_teams) == {"fire_team", "medical_team", "security_team"}, \
            f"Unexpected teams: {result.dispatched_teams}"
        assert set(result.dispatched_actions) == {"evacuate", "escalate", "secure_lab_block"}, \
            f"Unexpected actions: {result.dispatched_actions}"
        # Verify deduplication: fire_team appears in both rules but only once in output
        assert result.dispatched_teams.count("fire_team") == 1, "Duplicate fire_team found"

    finally:
        db.query(ResponseRule).delete()
        db.commit()
        db.close()

def test_zone_validation():
    from config import settings
    assert "campus-wide" in settings.VALID_ZONES
    assert "lab-block" in settings.VALID_ZONES
    assert "not-a-zone" not in settings.VALID_ZONES

def test_registration_no_admin_role():
    """Public registration always creates a student; role cannot be injected."""
    from services.auth_service import register_student, get_user_by_email
    from models.user import Role
    from database import SessionLocal, create_all_tables
    import models

    create_all_tables()
    db = SessionLocal()
    try:
        email = "roletest_unique_xyz@test.local"
        # Clean up if exists
        existing = get_user_by_email(db, email)
        if existing:
            db.delete(existing)
            db.commit()

        user = register_student(db, "Test User", email, "password123", "lab-block")
        assert user.role == Role.STUDENT, f"Expected student, got {user.role}"

        # Clean up
        db.delete(user)
        db.commit()
    finally:
        db.close()

def test_sqlite_fk_enforcement():
    """Foreign key violations must be rejected (PRAGMA foreign_keys=ON)."""
    from database import SessionLocal, create_all_tables
    from models.ack import Acknowledgement
    import models
    from sqlalchemy.exc import IntegrityError

    create_all_tables()
    db = SessionLocal()
    try:
        bad_ack = Acknowledgement(alert_id=99999, user_id=99999)
        db.add(bad_ack)
        try:
            db.commit()
            assert False, "Should have raised IntegrityError for bad FK"
        except IntegrityError:
            db.rollback()
    finally:
        db.close()

check("password hash + verify",             test_password_hash)
check("JWT round-trip",                     test_jwt_round_trip)
check("JWT expired token rejected",         test_jwt_expired)
check("rules engine multi-match+dedup",     test_rules_multi_match)
check("zone validation",                    test_zone_validation)
check("public register -> always student",   test_registration_no_admin_role)
check("SQLite FK enforcement",              test_sqlite_fk_enforcement)

# ── Summary ────────────────────────────────────────────────────────────────────
passed = sum(1 for _, ok, _ in results if ok)
failed = sum(1 for _, ok, _ in results if not ok)
print(f"\n{'='*40}")
print(f"Results: {passed} passed, {failed} failed out of {len(results)} checks")
if failed:
    print("FAILED checks:")
    for label, ok, err in results:
        if not ok:
            print(f"  - {label}: {err}")
    sys.exit(1)
else:
    print("ALL CHECKS PASSED")
