"""
Seed the AlertX database with realistic demo data.

Run after tables are created:  python seed.py
Re-running is safe — existing emails are skipped, existing rules are skipped.
To start completely fresh: delete alertx.db then run this script.
"""

import sys
import os
import uuid
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(__file__))

from database import SessionLocal, create_all_tables
import models

from services.auth_service import hash_password, get_user_by_email
from models.user import User, Role
from models.rule import ResponseRule
from models.alert import Alert, AlertUpdate, AlertStatus, NotifyStatus, Severity, IncidentType
from models.ack import Acknowledgement
from models.notification import NotificationLog, NotificationChannel, NotificationStatus
from models.audit import AuditLog
from models.dispatch import Dispatch, DispatchStatus


# ── Users ──────────────────────────────────────────────────────────────────────

USERS = [
    # Admins
    {"user_id": "u-admin-1", "name": "Dr. Priya Sharma",   "email": "priya.sharma@campus.edu",   "password": "admin1pass", "role": Role.ADMIN,   "zone": None,        "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-admin-2", "name": "Mr. Arjun Mehta",    "email": "arjun.mehta@campus.edu",    "password": "admin2pass", "role": Role.ADMIN,   "zone": None,        "department": None, "team": None, "team_specialization": None},

    # Lab Block students
    {"user_id": "u-s-101", "name": "Asha Patel",       "email": "asha@campus.edu",       "password": "student123", "role": Role.STUDENT, "zone": "lab-block", "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-102", "name": "Rajan Singh",       "email": "rajan@campus.edu",      "password": "student123", "role": Role.STUDENT, "zone": "lab-block", "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-103", "name": "Priya Nair",        "email": "priya.n@campus.edu",    "password": "student123", "role": Role.STUDENT, "zone": "lab-block", "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-104", "name": "Vikram Joshi",      "email": "vikram@campus.edu",     "password": "student123", "role": Role.STUDENT, "zone": "lab-block", "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-105", "name": "Meena Kapoor",      "email": "meena@campus.edu",      "password": "student123", "role": Role.STUDENT, "zone": "lab-block", "department": None, "team": None, "team_specialization": None},

    # Library students
    {"user_id": "u-s-106", "name": "Amit Kumar",        "email": "amit@campus.edu",       "password": "student123", "role": Role.STUDENT, "zone": "library",   "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-107", "name": "Sneha Rao",         "email": "sneha@campus.edu",      "password": "student123", "role": Role.STUDENT, "zone": "library",   "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-108", "name": "Rahul Desai",       "email": "rahul@campus.edu",      "password": "student123", "role": Role.STUDENT, "zone": "library",   "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-109", "name": "Kavya Reddy",       "email": "kavya@campus.edu",      "password": "student123", "role": Role.STUDENT, "zone": "library",   "department": None, "team": None, "team_specialization": None},

    # Hostel A students
    {"user_id": "u-s-110", "name": "Dev Sharma",        "email": "dev@campus.edu",        "password": "student123", "role": Role.STUDENT, "zone": "hostel-a",  "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-111", "name": "Meera Joshi",       "email": "meera@campus.edu",      "password": "student123", "role": Role.STUDENT, "zone": "hostel-a",  "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-112", "name": "Suresh Pillai",     "email": "suresh@campus.edu",     "password": "student123", "role": Role.STUDENT, "zone": "hostel-a",  "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-113", "name": "Anjali Verma",      "email": "anjali@campus.edu",     "password": "student123", "role": Role.STUDENT, "zone": "hostel-a",  "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-114", "name": "Nikhil Bose",       "email": "nikhil@campus.edu",     "password": "student123", "role": Role.STUDENT, "zone": "hostel-a",  "department": None, "team": None, "team_specialization": None},

    # Admin Block students
    {"user_id": "u-s-115", "name": "Karan Verma",       "email": "karan@campus.edu",      "password": "student123", "role": Role.STUDENT, "zone": "admin-block", "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-116", "name": "Divya Menon",       "email": "divya@campus.edu",      "password": "student123", "role": Role.STUDENT, "zone": "admin-block", "department": None, "team": None, "team_specialization": None},
    {"user_id": "u-s-117", "name": "Rohit Ghosh",       "email": "rohit@campus.edu",      "password": "student123", "role": Role.STUDENT, "zone": "admin-block", "department": None, "team": None, "team_specialization": None},

    # Faculty
    {"user_id": "u-f-001", "name": "Prof. Ananya Iyer",   "email": "ananya.iyer@campus.edu",   "password": "faculty123", "role": Role.FACULTY,    "zone": "lab-block",   "department": "Computer Science", "team": None, "team_specialization": None},
    {"user_id": "u-f-002", "name": "Dr. Suresh Nair",     "email": "suresh.nair@campus.edu",   "password": "faculty123", "role": Role.FACULTY,    "zone": "library",     "department": "Physics",          "team": None, "team_specialization": None},
    {"user_id": "u-f-003", "name": "Prof. Lakshmi Pillai","email": "lakshmi.p@campus.edu",     "password": "faculty123", "role": Role.FACULTY,    "zone": "admin-block", "department": "Administration",   "team": None, "team_specialization": None},

    # Responders
    {"user_id": "u-r-001", "name": "Cmdr. Ramesh Pillai", "email": "ramesh.r@campus.edu",      "password": "responder123", "role": Role.RESPONDER, "zone": None, "department": None, "team": "fire_team",     "team_specialization": "fire"},
    {"user_id": "u-r-002", "name": "Dr. Leela Sharma",    "email": "leela.s@campus.edu",       "password": "responder123", "role": Role.RESPONDER, "zone": None, "department": None, "team": "medical_team",  "team_specialization": "medical"},
    {"user_id": "u-r-003", "name": "Insp. Kabir Das",     "email": "kabir.d@campus.edu",       "password": "responder123", "role": Role.RESPONDER, "zone": None, "department": None, "team": "security_team", "team_specialization": "security"},
    {"user_id": "u-r-004", "name": "Coord. Preethi Nair", "email": "preethi.n@campus.edu",     "password": "responder123", "role": Role.RESPONDER, "zone": None, "department": None, "team": "admin_team",    "team_specialization": "disaster"},
]


def seed_users(db):
    created = 0
    for data in USERS:
        if get_user_by_email(db, data["email"]):
            continue
        user = User(
            user_id=data["user_id"],
            name=data["name"],
            email=data["email"].lower(),
            hashed_password=hash_password(data["password"]),
            role=data["role"],
            zone=data["zone"],
            department=data.get("department"),
            team=data.get("team"),
            team_specialization=data.get("team_specialization"),
            availability="available" if data["role"] == Role.RESPONDER else None,
        )
        db.add(user)
        created += 1
    db.commit()
    print(f"  Users: {created} created, {len(USERS) - created} already existed")


# ── Response rules ─────────────────────────────────────────────────────────────

def seed_rules(db):
    if db.query(ResponseRule).count() > 0:
        print("  Rules: already seeded, skipping")
        return

    rules = [
        ResponseRule(name="Fire – Critical (any zone)",       incident_type="fire",           severity="Critical",      zone=None,          priority=10,  teams=["fire_team", "medical_team", "security_team"], actions=["evacuate", "escalate", "notify_fire_department"]),
        ResponseRule(name="Fire – High (any zone)",           incident_type="fire",           severity="High",          zone=None,          priority=20,  teams=["fire_team", "security_team"],                   actions=["notify_fire_team", "monitor_situation"]),
        ResponseRule(name="Fire – Lab Block (any severity)",  incident_type="fire",           severity=None,            zone="lab-block",   priority=30,  teams=["fire_team"],                                     actions=["secure_lab_equipment", "evacuate_lab"]),
        ResponseRule(name="Medical – Any",                    incident_type="medical",        severity=None,            zone=None,          priority=10,  teams=["medical_team"],                                  actions=["dispatch_ambulance", "clear_access_path"]),
        ResponseRule(name="Medical – Critical",               incident_type="medical",        severity="Critical",      zone=None,          priority=5,   teams=["medical_team", "admin_team"],                    actions=["call_hospital", "dispatch_ambulance", "escalate"]),
        ResponseRule(name="Security – Critical",              incident_type="security",       severity="Critical",      zone=None,          priority=10,  teams=["security_team", "admin_team"],                   actions=["lockdown_campus", "notify_police", "escalate"]),
        ResponseRule(name="Security – High",                  incident_type="security",       severity="High",          zone=None,          priority=20,  teams=["security_team"],                                 actions=["increase_patrol", "monitor_cctv"]),
        ResponseRule(name="Weather – Any",                    incident_type="weather",        severity=None,            zone=None,          priority=10,  teams=["admin_team"],                                    actions=["weather_advisory", "secure_outdoor_equipment"]),
        ResponseRule(name="Evacuation – Any",                 incident_type="evacuation",     severity=None,            zone=None,          priority=10,  teams=["security_team", "admin_team"],                   actions=["full_evacuation", "muster_roll", "notify_wardens"]),
        ResponseRule(name="Infrastructure – Critical",        incident_type="infrastructure", severity="Critical",      zone=None,          priority=10,  teams=["admin_team"],                                    actions=["isolate_affected_area", "notify_maintenance", "escalate"]),
    ]

    for r in rules:
        db.add(r)
    db.commit()
    print(f"  Rules: {len(rules)} created")


# ── Realistic demo alerts ──────────────────────────────────────────────────────

def seed_alerts(db):
    if db.query(Alert).count() > 0:
        print("  Alerts: already exist, skipping")
        return

    # Fetch user objects
    def get_user(email):
        return db.query(User).filter(User.email == email).first()

    admin1 = get_user("priya.sharma@campus.edu")
    admin2 = get_user("arjun.mehta@campus.edu")

    now = datetime.now(timezone.utc)

    alerts_data = [
        # ── RESOLVED: Gas leak in Lab Block (3 days ago) ──────────────────────
        {
            "alert_id": "a-001",
            "title": "Gas Leak Detected — Lab Block",
            "message": "The lab safety sensor has detected elevated LPG levels on the ground floor of Lab Block. Source suspected near the chemistry storage room.",
            "instructions": "Evacuate Lab Block immediately. Do NOT use elevators. Do NOT operate any electrical switches. Assemble at the sports ground (Gate 3). Keep all mobile phones away from the building.",
            "severity": Severity.CRITICAL,
            "incident_type": IncidentType.EVACUATION,
            "zones": ["lab-block"],
            "status": AlertStatus.RESOLVED,
            "dispatched_teams": ["fire_team", "security_team", "admin_team"],
            "dispatched_actions": ["full_evacuation", "muster_roll", "notify_wardens"],
            "created_by": admin1.id,
            "created_at": now - timedelta(days=3, hours=4),
            "resolved_at": now - timedelta(days=3, hours=2),
            "updates": [
                {"message": "Fire and safety team has arrived. Gas supply to Lab Block has been shut off.", "created_at": now - timedelta(days=3, hours=3, minutes=30), "by": admin1.id},
                {"message": "Ground floor cleared and ventilated. No injuries reported. Building inspection underway.", "created_at": now - timedelta(days=3, hours=3), "by": admin1.id},
                {"message": "All-clear issued. Lab Block is safe to re-enter. Chemistry lab will remain closed until further notice.", "created_at": now - timedelta(days=3, hours=2), "by": admin1.id},
            ],
            "ack_by": ["asha@campus.edu", "rajan@campus.edu", "priya.n@campus.edu", "vikram@campus.edu"],
            "dispatch_status": DispatchStatus.RESOLVED,
        },

        # ── RESOLVED: Heavy rain advisory (yesterday) ─────────────────────────
        {
            "alert_id": "a-002",
            "title": "Severe Weather Advisory — Campus-wide",
            "message": "IMD has issued a red alert for heavy rainfall, strong winds (60–80 km/h), and possible hailstorm in the district between 2 PM and 7 PM today.",
            "instructions": "All outdoor activities are suspended. Students and staff must remain indoors. Close all windows and doors. Avoid standing near tall trees or metal structures. Emergency contacts are pinned below.",
            "severity": Severity.HIGH,
            "incident_type": IncidentType.WEATHER,
            "zones": ["campus-wide"],
            "status": AlertStatus.RESOLVED,
            "dispatched_teams": ["admin_team"],
            "dispatched_actions": ["weather_advisory", "secure_outdoor_equipment"],
            "created_by": admin1.id,
            "created_at": now - timedelta(days=1, hours=5),
            "resolved_at": now - timedelta(days=1),
            "updates": [
                {"message": "Storm has arrived. Winds are strong. All buildings are secure. Maintenance team is on standby.", "created_at": now - timedelta(days=1, hours=3), "by": admin1.id},
                {"message": "Weather is clearing. Advisory will be lifted once wind speeds drop below 30 km/h.", "created_at": now - timedelta(days=1, hours=1), "by": admin1.id},
            ],
            "ack_by": ["asha@campus.edu", "amit@campus.edu", "sneha@campus.edu", "dev@campus.edu", "meera@campus.edu", "karan@campus.edu"],
            "dispatch_status": DispatchStatus.RESOLVED,
        },

        # ── ACTIVE / UPDATED: Medical emergency in Hostel A (2 hours ago) ─────
        {
            "alert_id": "a-003",
            "title": "Medical Emergency — Hostel A, Room 214",
            "message": "A student in Room 214, Hostel A has reported a severe allergic reaction and is unresponsive. Campus medical team has been dispatched.",
            "instructions": "Clear the corridor on the second floor of Hostel A. Do NOT crowd near Room 214. If you have an EpiPen or antihistamines, bring them to the medical room immediately. Avoid using the main staircase — keep it clear for the medical team.",
            "severity": Severity.CRITICAL,
            "incident_type": IncidentType.MEDICAL,
            "zones": ["hostel-a"],
            "status": AlertStatus.UPDATED,
            "dispatched_teams": ["medical_team", "admin_team"],
            "dispatched_actions": ["call_hospital", "dispatch_ambulance", "escalate"],
            "created_by": admin2.id,
            "created_at": now - timedelta(hours=2),
            "resolved_at": None,
            "updates": [
                {"message": "Campus doctor has arrived. Patient is conscious and receiving first aid. Ambulance has been called.", "created_at": now - timedelta(hours=1, minutes=40), "by": admin2.id},
                {"message": "Patient has been stabilised and transported to City Hospital. Family has been notified. Corridor is now clear.", "created_at": now - timedelta(hours=1, minutes=10), "by": admin2.id},
            ],
            "ack_by": ["dev@campus.edu", "meera@campus.edu", "suresh@campus.edu"],
            "dispatch_status": DispatchStatus.IN_PROGRESS,
        },

        # ── ACTIVE: Power outage in Library (45 mins ago) ─────────────────────
        {
            "alert_id": "a-004",
            "title": "Power Outage — Library Building",
            "message": "An unplanned power outage has affected the entire Library building due to a fault in the main distribution panel. Maintenance is on site.",
            "instructions": "Save your work immediately on battery-powered devices. Do NOT use the elevators in the Library. The reading halls on floors 2 and 3 have emergency lighting. Exit if you feel unsafe. The outage is expected to last 1–2 hours.",
            "severity": Severity.MEDIUM,
            "incident_type": IncidentType.INFRASTRUCTURE,
            "zones": ["library"],
            "status": AlertStatus.ACTIVE,
            "dispatched_teams": ["admin_team"],
            "dispatched_actions": ["isolate_affected_area", "notify_maintenance"],
            "created_by": admin1.id,
            "created_at": now - timedelta(minutes=45),
            "resolved_at": None,
            "updates": [],
            "ack_by": ["amit@campus.edu", "sneha@campus.edu"],
            "dispatch_status": DispatchStatus.ACCEPTED,
        },

        # ── ACTIVE: Suspicious vehicle near Admin Block (20 mins ago) ─────────
        {
            "alert_id": "a-005",
            "title": "Security Alert — Unidentified Vehicle Near Admin Block",
            "message": "Security personnel have spotted an unidentified vehicle parked near the Admin Block entrance for over 90 minutes. The vehicle has no campus parking permit. Police have been notified as a precaution.",
            "instructions": "Avoid the main entrance of the Admin Block. Use the side entrance on the east wing. Do NOT approach the vehicle. If you notice any suspicious activity, contact campus security immediately on 000-000-0001. Stay calm — this is a precautionary measure.",
            "severity": Severity.HIGH,
            "incident_type": IncidentType.SECURITY,
            "zones": ["admin-block", "campus-wide"],
            "status": AlertStatus.ACTIVE,
            "dispatched_teams": ["security_team"],
            "dispatched_actions": ["increase_patrol", "monitor_cctv"],
            "created_by": admin2.id,
            "created_at": now - timedelta(minutes=20),
            "resolved_at": None,
            "updates": [],
            "ack_by": ["karan@campus.edu", "divya@campus.edu"],
            "dispatch_status": DispatchStatus.ASSIGNED,
        },
    ]

    for data in alerts_data:
        alert = Alert(
            alert_id=data["alert_id"],
            title=data["title"],
            message=data["message"],
            instructions=data["instructions"],
            severity=data["severity"],
            incident_type=data["incident_type"],
            zones=data["zones"],
            status=data["status"],
            notify_status=NotifyStatus.SENT,
            dispatched_teams=data.get("dispatched_teams", []),
            dispatched_actions=data.get("dispatched_actions", []),
            created_by=data["created_by"],
            created_at=data["created_at"],
            resolved_at=data.get("resolved_at"),
        )
        db.add(alert)
        db.flush()  # get alert.id

        # Add updates
        for u in data.get("updates", []):
            update = AlertUpdate(
                alert_id=alert.id,
                message=u["message"],
                created_by=u["by"],
                created_at=u["created_at"],
            )
            db.add(update)

        # Add acknowledgements
        for email in data.get("ack_by", []):
            student = db.query(User).filter(User.email == email).first()
            if student:
                ack = Acknowledgement(
                    alert_id=alert.id,
                    user_id=student.id,
                    acked_at=data["created_at"] + timedelta(minutes=5),
                )
                db.add(ack)

        # Add notification log entries
        targets = db.query(User).filter(User.role == Role.STUDENT)
        if "campus-wide" not in data["zones"]:
            targets = targets.filter(User.zone.in_(data["zones"]))
        for student in targets.all():
            db.add(NotificationLog(
                alert_id=alert.id,
                channel=NotificationChannel.IN_APP,
                recipient_id=student.id,
                payload={"alert_id": data["alert_id"], "title": data["title"]},
                status=NotificationStatus.SENT,
                sent_at=data["created_at"],
            ))

        # Create one Dispatch row per dispatched team so responders see their assignments
        d_status = data.get("dispatch_status", DispatchStatus.ASSIGNED)
        for team_name in data.get("dispatched_teams", []):
            dispatch = Dispatch(
                dispatch_id=f"d-{uuid.uuid4().hex[:8]}",
                alert_id=alert.id,
                team_name=team_name,
                status=d_status,
                status_history=[
                    {
                        "status": DispatchStatus.ASSIGNED,
                        "note": "Auto-dispatched on alert creation",
                        "timestamp": data["created_at"].isoformat(),
                        "responder_id": None,
                    }
                ],
                created_at=data["created_at"],
            )
            db.add(dispatch)

        # Audit entry
        db.add(AuditLog(
            log_id=f"l-{uuid.uuid4().hex[:12]}",
            actor_id=data["created_by"],
            action="create_alert",
            alert_id=data["alert_id"],
            detail={"title": data["title"], "severity": data["severity"]},
            timestamp=data["created_at"],
        ))

    db.commit()
    print(f"  Alerts: {len(alerts_data)} created with updates and acknowledgements")


# ── Main ───────────────────────────────────────────────────────────────────────

def main():
    print("Creating tables …")
    create_all_tables()
    print("Seeding …")
    db = SessionLocal()
    try:
        seed_users(db)
        seed_rules(db)
        seed_alerts(db)
        print("Done. Database ready.")
        print()
        print("Demo credentials:")
        print("  Admin:   priya.sharma@campus.edu / admin1pass")
        print("  Admin:   arjun.mehta@campus.edu  / admin2pass")
        print("  Student: asha@campus.edu          / student123  (lab-block)")
        print("  Student: amit@campus.edu          / student123  (library)")
        print("  Student: dev@campus.edu           / student123  (hostel-a)")
        print("  Student: karan@campus.edu         / student123  (admin-block)")
        print("  Faculty: ananya.iyer@campus.edu   / faculty123  (lab-block, CS)")
        print("  Faculty: suresh.nair@campus.edu   / faculty123  (library, Physics)")
        print("  Faculty: lakshmi.p@campus.edu     / faculty123  (admin-block, Admin)")
        print("  Responder: ramesh.r@campus.edu    / responder123  (fire_team)")
        print("  Responder: leela.s@campus.edu     / responder123  (medical_team)")
        print("  Responder: kabir.d@campus.edu     / responder123  (security_team)")
        print("  Responder: preethi.n@campus.edu   / responder123  (admin_team)")
        print("  (all students use password: student123)")
    finally:
        db.close()


if __name__ == "__main__":
    main()
