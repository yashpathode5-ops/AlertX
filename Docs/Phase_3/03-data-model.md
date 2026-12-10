# Phase 3, Step 3: Data Model (DynamoDB)

## Alerts
| Attribute | Type | Notes |
|---|---|---|
| `alertId` (PK) | string | UUID |
| `title` | string | |
| `message` | string | |
| `instructions` | string | What people should do |
| `severity` | string | Critical, High, Medium, Informational |
| `zones` | list | Zone ids or `campus-wide` |
| `status` | string | Active, Updated, Resolved |
| `updates` | list | `{message, createdAt, createdBy}` |
| `notifyStatus` | string | sent, failed |
| `createdBy` | string | Admin user id |
| `createdAt`, `resolvedAt` | string | ISO timestamps |

## Acks
| Attribute | Type | Notes |
|---|---|---|
| `alertId` (PK) | string | |
| `userId` (SK) | string | One row per alert and user, so duplicates are impossible |
| `ackedAt` | string | |

## Users
| Attribute | Type | Notes |
|---|---|---|
| `userId` (PK) | string | Cognito `sub` |
| `name`, `email` | string | |
| `role` | string | admin or student |
| `zone` | string | Student's zone |

## AuditLog
| Attribute | Type | Notes |
|---|---|---|
| `logId` (PK) | string | |
| `actor` | string | User id |
| `action` | string | create_alert, add_update, resolve_alert |
| `alertId` | string | |
| `timestamp` | string | |

## Zones (fixed list)
`campus-wide`, `lab-block`, `library`, `hostel-a`, `admin-block`

## Targeted count
Count of Users whose zone matches the alert's zones (all students for `campus-wide`).

## Done when
Every endpoint can be served by these tables.
