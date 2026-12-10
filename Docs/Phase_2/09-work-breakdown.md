# Phase 2, Step 9: Work Breakdown

| Component | Main tasks | Depends on |
|---|---|---|
| Authentication | User pool, groups, demo users, login screens, token handling | Cloud setup |
| Alert management | Create, list, detail, update, resolve | Data model, API contract |
| Acknowledgement | Acknowledge endpoint, stats, student button, admin progress | Alert management |
| Student interface | Alert screen, updates, history, contacts | Mock data, then API |
| Admin dashboard | Create form, incidents list, progress, timeline, audit view | Mock data, then API |
| Notification | SNS topic, publish on create, failure handling | Alert management |
| Data layer | Tables, seed data | Data model |
| Deployment | API Gateway, Lambda, Amplify, environment variables | All components |
| Monitoring | Logs, error alarm | Deployment |
| Testing | Test cases, test pass, bug tracking | Requirements |
| Demo and pitch | Script, slides, architecture diagram, backup recording | Working system |

## Rule
Each component has one owner. Owners can ask for help, but decisions about their component stay with them.

## Done when
Every component has an owner and a dependency order.
