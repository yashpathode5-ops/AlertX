# Phase 2, Step 5: Role-Permission Matrix

| Action | Admin | Student | Unauthenticated |
|---|---|---|---|
| Log in | Yes | Yes | n/a |
| Create alert | Yes | No | No |
| Post incident update | Yes | No | No |
| Resolve incident | Yes | No | No |
| View alerts | All | Own zone and campus-wide | No |
| View alert detail and timeline | All | Own zone and campus-wide | No |
| Acknowledge | No | Yes | No |
| View acknowledgement stats | Yes | No | No |
| View audit log | Yes | No | No |

## Enforcement
- Cognito groups `admin` and `student`
- API Gateway authorizer rejects unauthenticated requests
- Each admin function also checks the group claim and returns 403 for non-admins

## Done when
Every endpoint in Phase 3, Step 4 has a row in this matrix.
