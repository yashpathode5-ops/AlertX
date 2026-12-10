# Phase 2, Step 6: Technology Stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend | React, Vite, Tailwind | Fast to build, one codebase, responsive |
| Hosting | AWS Amplify | Simple deploy from the repository |
| API | Amazon API Gateway | Managed REST API with an authorizer |
| Backend logic | AWS Lambda (Python) | Serverless, no server upkeep |
| Database | Amazon DynamoDB | Simple key access, scales automatically |
| Authentication | Amazon Cognito | Users, groups and tokens built in |
| Notification | Amazon SNS | Distribution to subscribed channels |
| Monitoring | Amazon CloudWatch | Logs, metrics, alarms |
| Static assets | Amazon S3 (optional) | Images and map assets |
| Live updates | Polling every 5 seconds | Simple, reliable for a prototype |

## Key decision
SNS alone cannot update a web dashboard. The frontend polls the API for fresh data. WebSockets are future work.

## Done when
Every service has a stated reason and a mapped requirement.
