# Phase 3, Step 7: Backend Design

## Lambda functions (one per endpoint)
`create_alert`, `list_alerts`, `get_alert`, `add_update`, `resolve_alert`, `acknowledge`, `get_stats`, `get_audit`

## Shared helpers
| Helper | Purpose |
|---|---|
| `auth.py` | Read user id and group from the token claims; `require_admin()` |
| `response.py` | Consistent success and error responses with CORS headers |
| `validate.py` | Check required fields, severity value, zone list |
| `audit.py` | Write an audit entry |

## Rules per function
- **create_alert:** require admin, validate, store, write audit, publish to SNS inside try/catch, record `notifyStatus`
- **list_alerts:** if student, filter by the user's zone and `campus-wide`
- **acknowledge:** require student, reject if resolved, one row per alert and user (conditional write makes duplicates harmless)
- **get_stats:** compute targeted, acknowledged and pending from Users and Acks
- **resolve_alert:** require admin, set status and `resolvedAt`, write audit

## Error handling
- Every function returns the standard error shape
- Unexpected errors are logged to CloudWatch and return a 500 with a generic message

## Local testing
Each handler can be called from a test script with a sample event, so logic can be checked before deployment.

## Done when
Each endpoint in Step 4 has a function, helper usage and validation rules defined.
