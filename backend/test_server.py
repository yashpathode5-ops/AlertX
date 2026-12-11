"""
Test that the FastAPI app can start and serve requests.
Uses only stdlib urllib — no requests dependency needed.
"""

import sys
import os
import time
import threading
import json
import urllib.request
import urllib.error

os.chdir(os.path.dirname(__file__))
sys.path.insert(0, os.path.dirname(__file__))


def http_get(url, token=None):
    req = urllib.request.Request(url)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=2) as resp:
        return resp.status, json.loads(resp.read().decode())


def http_post(url, data, token=None):
    body = json.dumps(data).encode()
    req = urllib.request.Request(url, data=body, method="POST")
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=2) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())


def run_server():
    import uvicorn
    from main import app
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="error")


# Start server in a background thread
server_thread = threading.Thread(target=run_server, daemon=True)
server_thread.start()

# Wait for server to be ready
print("Waiting for server to start...")
for _ in range(10):
    time.sleep(0.5)
    try:
        status, body = http_get("http://127.0.0.1:8000/health")
        if status == 200:
            print(f"PASS  Server started: {body}")
            break
    except Exception:
        pass
else:
    print("FAIL  Server did not start within 5 seconds")
    sys.exit(1)

failures = []


def check(label, fn):
    try:
        fn()
        print(f"PASS  {label}")
    except Exception as e:
        print(f"FAIL  {label}: {e}")
        failures.append(label)


# Root
def test_root():
    status, body = http_get("http://127.0.0.1:8000/")
    assert status == 200
    assert body["status"] == "ok"

check("GET /", test_root)

# Login as admin
token = None
def test_login():
    global token
    status, body = http_post(
        "http://127.0.0.1:8000/auth/login",
        {"email": "priya.sharma@campus.edu", "password": "admin1pass"},
    )
    assert status == 200, f"status={status} body={body}"
    assert "access_token" in body
    token = body["access_token"]

check("POST /auth/login (admin)", test_login)

# /auth/me
def test_me():
    assert token, "Login failed, skipping"
    status, body = http_get("http://127.0.0.1:8000/auth/me", token=token)
    assert status == 200, f"status={status}"
    assert body["role"] == "admin"

check("GET /auth/me", test_me)

# List alerts (should be empty initially)
def test_list_alerts():
    assert token
    status, body = http_get("http://127.0.0.1:8000/alerts", token=token)
    assert status == 200
    assert isinstance(body, list)

check("GET /alerts", test_list_alerts)

# No token -> 401 (HTTPBearer returns 401 for missing/malformed token per RFC 6750)
def test_no_token():
    try:
        status, body = http_get("http://127.0.0.1:8000/alerts")
        assert status == 401, f"Expected 401, got {status}"
    except urllib.error.HTTPError as e:
        assert e.code == 401, f"Expected 401, got {e.code}"

check("GET /alerts without token -> 401", test_no_token)

# Student cannot create alert
student_token = None
def test_student_login():
    global student_token
    status, body = http_post(
        "http://127.0.0.1:8000/auth/login",
        {"email": "asha@campus.edu", "password": "student123"},
    )
    assert status == 200
    student_token = body["access_token"]

check("POST /auth/login (student)", test_student_login)

def test_student_cannot_create_alert():
    assert student_token
    status, body = http_post(
        "http://127.0.0.1:8000/alerts",
        {
            "title": "Test", "message": "msg", "instructions": "do x",
            "severity": "High", "incident_type": "fire", "zones": ["lab-block"],
        },
        token=student_token,
    )
    assert status == 403, f"Expected 403, got {status} body={body}"

check("Student POST /alerts -> 403", test_student_cannot_create_alert)

# Admin creates an alert
alert_id = None
def test_create_alert():
    global alert_id
    assert token
    status, body = http_post(
        "http://127.0.0.1:8000/alerts",
        {
            "title": "Fire alarm in Lab Block",
            "message": "Smoke detected on second floor.",
            "instructions": "Evacuate using nearest stairs.",
            "severity": "Critical",
            "incident_type": "fire",
            "zones": ["lab-block"],
        },
        token=token,
    )
    assert status == 201, f"status={status} body={body}"
    assert body["status"] == "Active"
    # dispatchedTeams is populated only when matching rules exist in the DB;
    # the key must always be present (even if empty list)
    assert "dispatchedTeams" in body, f"Missing dispatchedTeams key in {body}"
    alert_id = body["alertId"]                 # camelCase response

check("POST /alerts (admin creates Critical fire alert)", test_create_alert)
# Student in lab-block sees the alert
def test_student_sees_alert():
    assert student_token and alert_id
    status, body = http_get(f"http://127.0.0.1:8000/alerts/{alert_id}", token=student_token)
    assert status == 200, f"status={status}"
    assert body["alertId"] == alert_id          # camelCase response

check("Student GET /alerts/{id} (zone match)", test_student_sees_alert)

# Student acknowledges
def test_student_acks():
    assert student_token and alert_id
    status, body = http_post(
        f"http://127.0.0.1:8000/alerts/{alert_id}/ack",
        {},
        token=student_token,
    )
    assert status == 200, f"status={status} body={body}"
    assert body["alertId"] == alert_id          # camelCase response

check("Student POST /alerts/{id}/ack", test_student_acks)

# Idempotent second ack
def test_idempotent_ack():
    assert student_token and alert_id
    status, body = http_post(
        f"http://127.0.0.1:8000/alerts/{alert_id}/ack",
        {},
        token=student_token,
    )
    assert status == 200
    assert body["alreadyAcknowledged"] is True  # camelCase response

check("Second ack is idempotent", test_idempotent_ack)

# Admin sees stats
def test_stats():
    assert token and alert_id
    status, body = http_get(f"http://127.0.0.1:8000/alerts/{alert_id}/stats", token=token)
    assert status == 200, f"status={status} body={body}"
    assert body["targeted"] > 0
    assert body["acknowledged"] >= 1
    assert isinstance(body["acknowledgedNames"], list)
    assert isinstance(body["pendingNames"], list)
    # The student who acked should appear by name, not by ID
    assert any("@" not in n for n in body["acknowledgedNames"]), "Names should not be email addresses"

check("GET /alerts/{id}/stats", test_stats)

# Admin resolves
def test_resolve():
    assert token and alert_id
    status, body = http_post(
        f"http://127.0.0.1:8000/alerts/{alert_id}/resolve",
        {},
        token=token,
    )
    assert status == 200, f"status={status} body={body}"
    assert body["status"] == "Resolved"

check("POST /alerts/{id}/resolve", test_resolve)

# Audit log
def test_audit():
    assert token
    status, body = http_get("http://127.0.0.1:8000/audit", token=token)
    assert status == 200, f"status={status}"
    assert body["total"] > 0

check("GET /audit", test_audit)

# Summary
print(f"\n{'='*40}")
if failures:
    print(f"FAILED: {len(failures)} checks failed:")
    for f in failures:
        print(f"  - {f}")
    sys.exit(1)
else:
    total = 13
    print(f"ALL {total} SERVER TESTS PASSED")
