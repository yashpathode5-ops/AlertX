# Phase 3, Step 4: API Design

All requests carry the Cognito token. Success returns JSON. Errors use one shape:
```json
{ "error": { "code": "FORBIDDEN", "message": "Admin role required" } }
```
Status codes: 200 OK, 201 Created, 400 invalid input, 401 unauthenticated, 403 wrong role, 404 not found.

| Method and path | Role | Purpose |
|---|---|---|
| `POST /alerts` | admin | Create alert |
| `GET /alerts?status=active\|resolved` | any | List alerts visible to the caller |
| `GET /alerts/{id}` | any | Alert detail and timeline |
| `POST /alerts/{id}/updates` | admin | Add update |
| `POST /alerts/{id}/resolve` | admin | Resolve |
| `POST /alerts/{id}/ack` | student | Acknowledge |
| `GET /alerts/{id}/stats` | admin | Acknowledgement statistics |
| `GET /audit` | admin | Audit log |

## Example: create alert
Request
```json
{
  "title": "Fire alarm in Lab Block",
  "message": "Smoke detected on the second floor.",
  "instructions": "Evacuate using the nearest stairs. Assemble at the main ground.",
  "severity": "Critical",
  "zones": ["lab-block"]
}
```
Response (201)
```json
{
  "alertId": "a-1001",
  "status": "Active",
  "notifyStatus": "sent",
  "createdAt": "2026-12-10T10:15:00Z"
}
```

## Example: stats
```json
{ "targeted": 12, "acknowledged": 7, "pending": ["u-104", "u-107", "u-111", "u-115", "u-118"] }
```

## Done when
Every endpoint has request, response and error examples, and no field names change after this step without telling everyone.
