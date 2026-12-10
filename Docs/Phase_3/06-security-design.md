# Phase 3, Step 6: Security Design

## Authentication
- Cognito user pool, email and password
- Tokens attached to every API call

## Authorization
| Layer | Control |
|---|---|
| API Gateway | Cognito authorizer rejects missing or invalid tokens (401) |
| Lambda | Reads the group claim; admin endpoints return 403 for non-admins |
| Data | Students only receive alerts for their own zone or campus-wide |

## Least privilege (IAM)
Each Lambda gets only the permissions it needs:
| Function | Needs |
|---|---|
| create alert | write Alerts, write AuditLog, publish to SNS |
| list and get alerts | read Alerts, read Users |
| acknowledge | write Acks, read Alerts |
| stats | read Acks, read Users |
| audit | read AuditLog |

## Other controls
- Input validation on every endpoint
- No secrets in the repository; configuration through environment variables
- CORS limited to the deployed frontend origin
- Audit log entry for every state change

## Known limits (state honestly)
- Demo uses fictional users and email only
- No rate limiting or advanced threat protection in the prototype

## Done when
Every role-permission row from Phase 2, Step 5 has an enforcement point here.
