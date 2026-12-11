"""
Seed the database with demo users, response rules and a sample alert.
Run once after the tables have been created:  python seed.py

Existing data is left untouched (email uniqueness prevents duplicate users).
"""

import sys
import os

# Allow running directly from the backend/ directory
sys.path.insert(0, os.path.dirname(__file__))

from database import SessionLocal, create_all_tables
import models  # triggers all model imports so tables are registered

from services.auth_service import hash_password, get_user_by_email
from models.user import User, Role
from models.rule import ResponseRule
from models.alert import Alert, AlertStatus, NotifyStatus


def seed_users(db):
    users_data = [
        # Admins
        {"user_id": "u-admin-1", "name": "Admin One", "email": "admin1@campus.edu",
         "password": "admin1pass", "role": Role.ADMIN, "zone": None},
        {"user_id": "u-admin-2", "name": "Admin Two", "email": "admin2@campus.edu",
         "password": "admin2pass", "role": Role.ADMIN, "zone": None},
        # Students — lab-block
        {"user_id": "u-s-101", "name": "Asha Patel", "email": "asha@campus.edu",
         "password": "student123", "role": Role.STUDENT, "zone": "lab-block"},
        {"user_id": "u-s-102", "name": "Rajan Singh", "email": "rajan@campus.edu",
         "password": "student123", "role": Role.STUDENT, "zone": "lab-block"},
        {"user_id": "u-s-103", "name": "Priya Nair", "email": "priya@campus.edu",
         "password": "student123", "role": Role.STUDENT, "zone": "lab-block"},
        # Students — library
        {"user_id": "u-s-104", "name": "Amit Kumar", "email": "amit@campus.edu",
         "password": "student123", "role": Role.STUDENT, "zone": "library"},
        {"user_id": "u-s-105", "name": "Sneha Rao", "email": "sneha@campus.edu",
         "password": "student123", "role": Role.STUDENT, "zone": "library"},
        # Students — hostel-a
        {"user_id": "u-s-106", "name": "Dev Sharma", "email": "dev@campus.edu",
         "password": "student123", "role": Role.STUDENT, "zone": "hostel-a"},
        {"user_id": "u-s-107", "name": "Meera Joshi", "email": "meera@campus.edu",
         "password": "student123", "role": Role.STUDENT, "zone": "hostel-a"},
        # Students — admin-block
        {"user_id": "u-s-108", "name": "Karan Verma", "email": "karan@campus.edu",
         "password": "student123", "role": Role.STUDENT, "zone": "admin-block"},
    ]

    created = 0
    for data in users_data:
        if get_user_by_email(db, data["email"]):
            continue
        user = User(
            user_id=data["user_id"],
            name=data["name"],
            email=data["email"].lower(),
            hashed_password=hash_password(data["password"]),
            role=data["role"],
            zone=data["zone"],
        )
        db.add(user)
        created += 1

    db.commit()
    print(f"  Users: {created} created, {len(users_data) - created} already existed")


def seed_rules(db):
    if db.query(ResponseRule).count() > 0:
        print("  Rules: already seeded, skipping")
        return

    rules = [
        ResponseRule(name="Fire – Critical (any zone)",
                     incident_type="fire", severity="Critical", zone=None, priority=10,
                     teams=["fire_team", "medical_team", "security_team"],
                     actions=["evacuate", "escalate", "notify_fire_team"]),
        ResponseRule(name="Fire – High (any zone)",
                     incident_type="fire", severity="High", zone=None, priority=20,
                     teams=["fire_team", "security_team"],
                     actions=["notify_fire_team", "monitor"]),
        ResponseRule(name="Fire – Lab Block (any severity)",
                     incident_type="fire", severity=None, zone="lab-block", priority=30,
                     teams=["fire_team"],
                     actions=["secure_lab_block"]),
        ResponseRule(name="Medical – Any",
                     incident_type="medical", severity=None, zone=None, priority=10,
                     teams=["medical_team"],
                     actions=["notify_medical", "clear_path"]),
        ResponseRule(name="Security – Critical (any zone)",
                     incident_type="security", severity="Critical", zone=None, priority=10,
                     teams=["security_team", "admin_team"],
                     actions=["lockdown", "escalate"]),
        ResponseRule(name="Security – High (any zone)",
                     incident_type="security", severity="High", zone=None, priority=20,
                     teams=["security_team"],
                     actions=["increase_patrol"]),
        ResponseRule(name="Weather – Any",
                     incident_type="weather", severity=None, zone=None, priority=10,
                     teams=["admin_team"],
                     actions=["weather_advisory"]),
        ResponseRule(name="Evacuation – Any",
                     incident_type="evacuation", severity=None, zone=None, priority=10,
                     teams=["security_team", "admin_team"],
                     actions=["evacuate", "muster_roll"]),
        ResponseRule(name="Infrastructure – Critical",
                     incident_type="infrastructure", severity="Critical", zone=None, priority=10,
                     teams=["admin_team"],
                     actions=["isolate_area", "notify_maintenance"]),
    ]

    for r in rules:
        db.add(r)
    db.commit()
    print(f"  Rules: {len(rules)} created")


def main():
    print("Creating tables …")
    create_all_tables()
    print("Seeding …")
    db = SessionLocal()
    try:
        seed_users(db)
        seed_rules(db)
        print("Done. Database ready.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
