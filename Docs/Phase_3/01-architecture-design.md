# Phase 3, Step 1: Architecture Design

## Overview
```
Student app ─┐                                   ┌─> DynamoDB (Alerts, Acks, Users, AuditLog)
             ├─> Amplify ─> API Gateway ─> Lambda┤
Admin app  ──┘   (hosting)  (Cognito authorizer) ├─> SNS topic ─> email subscribers
                                                 └─> CloudWatch (logs, alarm)
Cognito: user pool with groups `admin` and `student`
```

## Components
| Component | Responsibility |
|---|---|
| Student app | View alerts for own zone, acknowledge, view updates and history |
| Admin app | Create alerts, monitor acknowledgements, post updates, resolve, view audit |
| Amplify | Hosts both frontends |
| Cognito | Authentication, groups, tokens |
| API Gateway | Single REST entry point, validates tokens |
| Lambda | Business logic, one function per endpoint |
| DynamoDB | Stores alerts, acknowledgements, users, audit log |
| SNS | Sends the notification to subscribed channels |
| CloudWatch | Logs and error alarm |

## Design decisions
- Serverless everywhere, so there are no servers to manage and scaling is automatic
- SNS does not update the dashboard; the frontend polls the API every 5 seconds
- Notification failure is isolated from alert storage

## Done when
The diagram shows every component in the requirements and every arrow has a purpose.
