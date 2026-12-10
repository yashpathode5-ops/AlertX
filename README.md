# Campus Emergency Alert Hub

A campus emergency communication and incident coordination prototype. An authorized administrator publishes an alert to the whole campus or to specific zones, students acknowledge it, and the administrator watches acknowledgement progress live and posts updates until the incident is resolved.

> **Status:** Hackathon prototype built in 2 days on AWS. It is a simulation. It uses fictional zones and demo users and is not a replacement for real emergency protocols.

---

## Table of Contents
1. [Problem](#problem)
2. [Solution](#solution)
3. [Key Features](#key-features)
4. [Architecture](#architecture)
5. [Tech Stack](#tech-stack)
6. [User Roles](#user-roles)
7. [Project Structure](#project-structure)
8. [Getting Started](#getting-started)
9. [Configuration](#configuration)
10. [API Overview](#api-overview)
11. [Data Model](#data-model)
12. [Demo Scenario](#demo-scenario)
13. [Testing](#testing)
14. [Deployment](#deployment)
15. [Security](#security)
16. [Known Limitations](#known-limitations)
17. [Roadmap](#roadmap)
18. [Documentation](#documentation)
19. [Team](#team)
20. [Contributing](#contributing)
21. [License](#license)

---

## Problem
During campus emergencies such as fires, medical incidents, severe weather or security events, communication is fragmented across calls, messaging groups and announcements. There is no single trusted channel to send instructions, confirm who received them, and keep everyone updated. This causes confusion, delays and uncoordinated action.

## Solution
One interface that combines:
- Authorized alert publication
- Zone-aware targeting
- Acknowledgement monitoring
- Organized incident updates and a timeline
- An audit trail of every action

The goal is not just to send a notification, but to coordinate a response.

## Key Features

**Core**
- Login with role-based access (admin, student)
- Create alerts with title, message, instructions and severity (Critical, High, Medium, Informational)
- Target the whole campus or selected zones
- Notification through Amazon SNS
- Student view of active alerts and one-tap acknowledgement
- Admin dashboard with acknowledged, pending and total targeted counts
- Incident status: Active, Updated, Resolved

**Standout**
- Zone-based alert filtering
- Incident timeline with updates
- Audit trail of admin actions
- Alert templates (fire, medical, weather)
- Separate states for sent, delivered and acknowledged

**Optional**
- Campus map highlighting the affected zone
- Re-notify unacknowledged recipients

## Architecture

```
Student app ─┐                                   ┌─> DynamoDB (Alerts, Acks, Users, AuditLog)
             ├─> Amplify ─> API Gateway ─> Lambda┤
Admin app  ──┘   (hosting)  (Cognito authorizer) ├─> SNS ─> email subscribers
                                                 └─> CloudWatch (logs, alarm)
```

- Fully serverless; no servers to manage
- SNS sends the notification; it does not update the dashboard. The frontends poll the API every 5 seconds
- A notification failure never blocks an alert from being stored and shown

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Hosting | AWS Amplify |
| API | Amazon API Gateway |
| Backend | AWS Lambda (Python) |
| Database | Amazon DynamoDB |
| Authentication | Amazon Cognito |
| Notification | Amazon SNS |
| Monitoring | Amazon CloudWatch |

## User Roles

| Action | Admin | Student |
|---|---|---|
| Create, update, resolve alert | Yes | No |
| View alerts | All | Own zone and campus-wide |
| Acknowledge alert | No | Yes |
| View acknowledgement stats | Yes | No |
| View audit log | Yes | No |

## Project Structure

```
.
├── student/            Student web app
├── admin/              Admin web app
├── backend/            Lambda functions, helpers, local test scripts
├── infra/              Infrastructure notes, templates, seed data
├── docs/               Phase documents and diagrams
├── contract.md         API contract
├── mock-data.json      Sample data matching the contract
├── DEVELOPMENT_MODEL.md
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18 or later and npm
- Python 3.11 or later
- An AWS account with permission to use Cognito, DynamoDB, SNS, API Gateway, Lambda and Amplify
- AWS CLI configured for your chosen region

### 1. Clone
```bash
git clone <repository-url>
cd <repository-folder>
```

### 2. Run a frontend with mock data
```bash
cd student      # or: cd admin
npm install
cp .env.example .env
# set VITE_USE_MOCK=true in .env
npm run dev
```

### 3. Test the backend locally
```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python test_local.py
```

### 4. Set up AWS resources
Create these in one region and record the IDs in your `.env` files:
1. Cognito user pool, groups `admin` and `student`, and demo users
2. DynamoDB tables: `Alerts`, `Acks`, `Users`, `AuditLog`
3. SNS topic with confirmed email subscriptions
4. API Gateway with a Cognito authorizer and CORS enabled
5. Lambda functions attached to the API routes

### 5. Run against the real API
Set `VITE_USE_MOCK=false` and fill in the API URL and Cognito IDs, then run `npm run dev` again.

## Configuration

Each frontend uses an `.env` file. Never commit real values or credentials.

| Variable | Description |
|---|---|
| `VITE_USE_MOCK` | `true` to use `mock-data.json`, `false` for the real API |
| `VITE_API_BASE_URL` | API Gateway base URL |
| `VITE_AWS_REGION` | AWS region used for all services |
| `VITE_COGNITO_USER_POOL_ID` | Cognito user pool ID |
| `VITE_COGNITO_CLIENT_ID` | Cognito app client ID |

Lambda functions read table names and the SNS topic ARN from environment variables set at deployment.

## API Overview

All requests carry the Cognito token. Errors use one shape:
```json
{ "error": { "code": "FORBIDDEN", "message": "Admin role required" } }
```

| Method and path | Role | Purpose |
|---|---|---|
| `POST /alerts` | admin | Create alert |
| `GET /alerts?status=active\|resolved` | any | List alerts visible to the caller |
| `GET /alerts/{id}` | any | Alert detail and timeline |
| `POST /alerts/{id}/updates` | admin | Add an update |
| `POST /alerts/{id}/resolve` | admin | Resolve an incident |
| `POST /alerts/{id}/ack` | student | Acknowledge |
| `GET /alerts/{id}/stats` | admin | Acknowledgement statistics |
| `GET /audit` | admin | Audit log |

Full request and response examples are in `contract.md`.

## Data Model

| Table | Key | Purpose |
|---|---|---|
| Alerts | `alertId` | Alert content, severity, zones, status, updates |
| Acks | `alertId` + `userId` | One row per acknowledgement, so duplicates are impossible |
| Users | `userId` | Name, email, role, zone |
| AuditLog | `logId` | Actor, action, alert, timestamp |

Zones are a fixed list: `campus-wide`, `lab-block`, `library`, `hostel-a`, `admin-block`.

## Demo Scenario

A simulated fire alarm in the Lab Block:
1. Admin logs in and creates a **Critical** alert for `lab-block`
2. A student in `lab-block` sees the alert and instructions
3. The student acknowledges; the admin's count increases
4. A student in another zone does not see the alert
5. Admin posts an update; the timeline shows it
6. Admin resolves the incident; it moves to history
7. Admin opens the audit log to show every action

## Testing

The test plan covers authentication, role enforcement, validation, zone filtering, duplicate acknowledgement, failure handling, responsiveness and the full demo flow. See `docs/phase-3/10-test-design.md`.

```bash
cd backend && python test_local.py      # backend handlers
```

Before any demo, run the full scenario three times in a row on the deployed site with no errors.

## Deployment

1. Deploy Lambda functions and attach them to API Gateway routes
2. Enable CORS and the Cognito authorizer
3. Set environment variables for the functions and for Amplify
4. Deploy the frontends from the `main` branch using Amplify
5. Reseed demo data, confirm SNS email subscriptions, and run a smoke test
6. Export a backup of the tables and record the live URLs

Details are in `DEVELOPMENT_MODEL.md`, Phase 9.

## Security
- Cognito authentication on every request
- Role check inside every admin function, in addition to the API Gateway authorizer
- Students only receive alerts for their own zone or campus-wide
- Least-privilege permissions for each Lambda function
- Input validation on every endpoint
- Audit log for every state change
- No secrets in the repository

## Known Limitations
- Sending a notification is not proof of delivery or receipt. Only acknowledgement is shown as confirmed
- Polling every 5 seconds is simple but less efficient than WebSockets at large scale
- Email only; no SMS or push notifications
- Fictional zones and users; no integration with real campus systems
- No rate limiting or advanced threat protection in the prototype

## Roadmap
- WebSocket or push-based live updates
- SMS and push notification channels
- Multilingual alerts
- Offline-friendly student view
- Analytics on response times
- Integration with campus identity and location systems

## Documentation

| Document | Description |
|---|---|
| `DEVELOPMENT_MODEL.md` | The full phase-by-phase development model |
| `docs/phase-1` | Idea and requirement analysis |
| `docs/phase-2` | Planning and scope |
| `docs/phase-3` | System design |
| `contract.md` | API contract |

## Team

| Name | Role |
|---|---|
| _Add name_ | Team lead, AWS and deployment |
| _Add name_ | Backend, logic and integration |
| _Add name_ | Student interface |
| _Add name_ | Admin dashboard, testing and presentation |

## Contributing
1. Branch from `main` using `feat/<short-name>`
2. Keep commits small and messages clear
3. Do not change the API contract without telling the whole team
4. Open a pull request; someone other than the author tests it
5. A task is done when it works on the deployed site, matches the contract and has been tested by another member

## License
Add a license before sharing publicly (for example MIT). Until then, all rights are reserved by the authors.
