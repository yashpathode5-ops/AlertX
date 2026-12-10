# Phase 3, Step 9: Mock Data

Mock data matches the API contract exactly, so both interfaces can be built before the backend exists. Save as `mock-data.json` in the repository.

```json
{
  "currentUser": { "userId": "u-101", "name": "Asha", "role": "student", "zone": "lab-block" },
  "alerts": [
    {
      "alertId": "a-1001",
      "title": "Fire alarm in Lab Block",
      "message": "Smoke detected on the second floor.",
      "instructions": "Evacuate using the nearest stairs. Assemble at the main ground.",
      "severity": "Critical",
      "zones": ["lab-block"],
      "status": "Updated",
      "notifyStatus": "sent",
      "createdAt": "2026-12-10T10:15:00Z",
      "updates": [
        { "message": "Fire team has arrived.", "createdAt": "2026-12-10T10:22:00Z", "createdBy": "admin-1" }
      ]
    },
    {
      "alertId": "a-0999",
      "title": "Heavy rain advisory",
      "message": "Heavy rain expected this afternoon.",
      "instructions": "Avoid open grounds and use covered walkways.",
      "severity": "Informational",
      "zones": ["campus-wide"],
      "status": "Resolved",
      "notifyStatus": "sent",
      "createdAt": "2026-12-09T08:00:00Z",
      "updates": []
    }
  ],
  "stats": { "a-1001": { "targeted": 12, "acknowledged": 7, "pending": ["u-104", "u-107", "u-111", "u-115", "u-118"] } },
  "contacts": [
    { "name": "Campus Security", "number": "000-000-0001" },
    { "name": "Medical Room", "number": "000-000-0002" }
  ],
  "audit": [
    { "logId": "l-1", "actor": "admin-1", "action": "create_alert", "alertId": "a-1001", "timestamp": "2026-12-10T10:15:00Z" }
  ]
}
```

## Switch between mock and real API
Use an environment variable such as `VITE_USE_MOCK=true`. The shared API client returns this file when true and calls the real API when false.

## Done when
Both interfaces render every screen from this file.
