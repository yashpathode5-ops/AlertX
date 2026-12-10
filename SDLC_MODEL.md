# SDLC Model: Campus Emergency Alert Hub

This model follows the standard 15-phase software lifecycle and is adapted to the project: a serverless AWS prototype, built by a team of 4 in 2 days. Two phases were added (Demo and Presentation) and several steps were shrunk or removed. Every phase says what to do, what you must produce, and when you may move on.

## How to use this model

| Effort level | Meaning |
|---|---|
| **Full** | Do it properly. The project depends on it |
| **Light** | Do a short version, usually one page or one hour |
| **Skip** | Not needed for this prototype. Listed under "Future work" |

Do not move to the next phase until the "Done when" line is true. If time runs short, cut in this order: campus map, then escalation, then alert templates, then the audit view. Never cut testing or the smoke test.

## Phase overview

| # | Phase | Effort | Main output |
|---|---|---|---|
| 1 | Idea | Light | Problem statement, users, value proposition, feature ideas |
| 2 | Research | Light | Competitor notes, survey answers, feasibility |
| 3 | Requirements | Full | Requirements, MoSCoW list, MVP, one-page SRS |
| 4 | Planning | Light | Task list, milestones, roles, risks |
| 5 | Tech stack | Light | Confirmed stack and tools |
| 6 | System design | Full | Architecture, data model, API contract |
| 7 | UI/UX | Full | Personas, flows, wireframes, design system, clickable prototype |
| 8 | Setup | Full | Repository, cloud resources, local environments |
| 9 | Development | Full | Working backend, student app, admin app |
| 10 | Testing | Full | Test log, fixed bugs, frozen build |
| 11 | CI/CD | Light | Automatic frontend deploy, basic checks |
| 12 | Deployment | Full | Live production system |
| 13 | Monitoring | Light | Logs, alarm, backups |
| 14 | Documentation | Light | README, API doc, manuals, deployment guide |
| 15 | Demo and Presentation | Full | Script, deck, recording, rehearsals |
| 16 | Maintenance | Light | Feedback and next-version plan |

---

## Phase 1: Idea (Light)

1. **Identify the problem.** During a campus emergency there is no single reliable way to send instructions, confirm who received them, and keep people updated.
2. **Define the target user.**
   - Primary user: the campus emergency administrator.
   - Secondary users: students, faculty and staff, security personnel.
3. **Write the value proposition.** One interface that combines authorized alert publication, zone-aware targeting, acknowledgement monitoring and incident updates.
4. **Brainstorm features.** List every idea (zones, severity, timeline, audit log, templates, map, escalation, SMS, multilingual), without judging them yet. They are prioritized in Phase 3.
5. **Choose the demo scenario.** A simulated fire alarm in one campus block. Every later decision should help this scenario work.

**Done when:** the problem, users, value proposition and demo scenario each fit in one or two sentences.

---

## Phase 2: Research (Light)

1. **Competitor analysis.** Look at 3 or more existing campus alert or emergency management tools. For each, note how it notifies, whether it tracks acknowledgement, whether it supports escalation and incident tracking, and where it falls short. Do not claim the project is better than established products.
2. **User surveys and interviews.** Ask 3 to 5 students or staff:
   - How are emergency announcements communicated today?
   - Have you seen delayed or unclear alerts?
   - What would you need to know first in an emergency?
   - Would acknowledgement or zone-specific alerts be useful?
   Keep 3 to 5 short quotes for the pitch.
3. **Technical feasibility.** Confirm that the chosen AWS services can meet every requirement and that the team has access to them in one region.
4. **Cost and time feasibility.** Confirm that the services stay within the free tier or minimal cost, and that the core can be built in 2 days.
5. **Responsible-use and rules check** (replaces the legal and compliance check).
   - The prototype uses fictional users, zones and contacts only.
   - It does not claim to replace real emergency procedures.
   - Check the hackathon rules for allowed services and tools.

**Done when:** there is at least one real limitation of existing tools, a few survey answers, and a yes on feasibility.

---

## Phase 3: Requirements (Full)

1. **Gather requirements** from the problem, the research and the demo scenario.
2. **Functional requirements.**
   - Login with roles `admin` and `student`.
   - Admin creates an alert with title, message, instructions, severity and target zones.
   - Severity levels: Critical, High, Medium, Informational.
   - Publishing triggers a notification through SNS.
   - Students see active alerts for their zone or campus-wide.
   - Students acknowledge an alert once.
   - Admin sees acknowledged, pending and total targeted counts.
   - Admin posts incident updates, shown as a timeline.
   - Incident status moves Active, Updated, Resolved; admin can resolve.
   - Students see updates and resolved history, plus emergency contacts.
   - Every admin action is written to an audit log.
   - A notification failure is recorded without blocking the alert.
3. **Non-functional requirements.**
   - Security: admin actions enforced on the server; every request authenticated; least privilege.
   - Performance: a new alert is visible to students within about 10 seconds.
   - Reliability: a notification failure never blocks storing or showing an alert.
   - Data integrity: a duplicate acknowledgement is ignored.
   - Scalability and availability: managed, serverless services.
   - Usability and accessibility: acknowledge in 2 taps; mobile-first student view; severity shown by text and icon, not color alone.
   - Observability: logs and an error alarm.
   - Maintainability: frontend and backend separated by a written API contract.
4. **User stories and use cases.** Write 4 to 6 stories for each of the two roles, each with an acceptance criterion. Example: *as a student, I want to acknowledge an alert in two taps so the admin knows I received it.*
5. **Prioritize (MoSCoW).**

   | Priority | Features |
   |---|---|
   | **Must** | Login and roles, create alert, severity, targeting, student view, acknowledge, admin counts, incident status, database |
   | **Should** | Zone-based alerts, incident timeline, audit trail, notification status |
   | **Could** | Alert templates, campus map, re-notify unacknowledged |
   | **Won't (this version)** | SMS or push, multilingual alerts, analytics, offline mode, real campus integration |

6. **Define the MVP.** Every Must item working end to end on the deployed site.
7. **Write and approve a one-page requirements summary (SRS-lite).** Include scope, roles, requirements and the MoSCoW list. Every team member reads it and agrees before design starts.

**Done when:** the summary is approved and every requirement can be tested.

---

## Phase 4: Planning (Light)

1. **Choose a methodology.** Iterative and contract-first: agree the API contract and mock data, build each layer in parallel, then integrate.
2. **Work breakdown.** Split the work into components: authentication, alert management, acknowledgement, student interface, admin dashboard, notification, data layer, deployment, monitoring, testing, demo.
3. **Estimate effort.** Mark each task Small, Medium or Large, and check that the Must items fit in the time available.
4. **Milestones** (used instead of sprints):
   - Milestone 1: each layer works alone on mock data.
   - Milestone 2: the happy path works end to end on AWS.
   - Milestone 3: feature freeze.
   - Milestone 4: production site works from a clean browser on a second device.
5. **Assign roles** by work area: cloud and deployment, backend and integration, student interface, admin interface with testing and presentation. Give each component one owner. Adjust the roles once you know each person's skills.
6. **Risk analysis.**

   | Risk | Mitigation |
   |---|---|
   | Very short timeline | Must items first, cut order above |
   | Team new to AWS | Managed services; frontends use mock data until cloud is ready |
   | CORS and token errors | Integrate early |
   | Field mismatch between frontend and backend | Contract and mock data |
   | SNS email not confirmed | Confirm subscriptions at setup |
   | Live demo failure | Seeded data and a backup recording |

7. **Cost check** (replaces budget). Use free-tier services, set a billing alert, and note the estimated monthly cost at small scale for the pitch.

**Done when:** every task has an owner, the milestones are agreed and the high-impact risks have a mitigation.

---

## Phase 5: Tech Stack (Light)

1. **Frontend:** React, Vite and Tailwind. Two apps: student and admin.
2. **Backend:** AWS Lambda in Python, one function per endpoint.
3. **Database:** Amazon DynamoDB (on-demand).
4. **Hosting and cloud:** AWS Amplify for the frontends, Amazon API Gateway for the API, one AWS region for everything.
5. **Third-party services and APIs:** Amazon Cognito (authentication and groups), Amazon SNS (notification). No external APIs are needed.
6. **Tools:** VS Code, Git and GitHub, Postman or curl, AWS CLI, and a shared task board.
7. **Live updates:** the apps poll the API every 5 seconds. SNS does not update a web dashboard on its own.

**Done when:** every service has a stated reason and everyone has the tools installed.

---

## Phase 6: System Design (Full)

1. **Architecture style.** Serverless: static frontends, a managed API, one function per endpoint, managed database and notification service. No servers to maintain.
2. **HLD (components and data flow).** User interfaces, Amplify, API Gateway with the Cognito authorizer, Lambda, DynamoDB, SNS, CloudWatch. Write down three flows:
   - Admin creates and publishes an alert.
   - Student sees and acknowledges it.
   - Admin monitors, posts an update and resolves.
3. **LLD (functions and components).**
   - Backend functions: create alert, list alerts, get alert, add update, resolve, acknowledge, get stats, get audit.
   - Shared helpers: token reader and admin check, response builder with CORS headers, validators, audit writer.
   - Frontend: pages for each screen, plus shared components (alert card, severity badge, status badge, timeline item).
4. **DB schema and ER diagram.**
   - `Alerts`: alertId, title, message, instructions, severity, zones, status, updates, notifyStatus, createdBy, createdAt, resolvedAt.
   - `Acks`: alertId plus userId as the key, ackedAt. One row per user and alert means duplicates are impossible.
   - `Users`: userId, name, email, role, zone.
   - `AuditLog`: logId, actor, action, alertId, timestamp.
   - Zones are a fixed list: `campus-wide`, `lab-block`, `library`, `hostel-a`, `admin-block`.
5. **API design.** Write `contract.md` with request, response, status codes and one error format for each endpoint:
   `POST /alerts`, `GET /alerts`, `GET /alerts/{id}`, `POST /alerts/{id}/updates`, `POST /alerts/{id}/resolve`, `POST /alerts/{id}/ack`, `GET /alerts/{id}/stats`, `GET /audit`.
6. **Security design.**
   - Cognito groups `admin` and `student`; the authorizer rejects requests without a valid token.
   - Every admin function also checks the group and returns 403 otherwise.
   - Students only receive their zone and campus-wide alerts.
   - One minimal permission set per function.
   - Input validation on every endpoint; CORS limited to the frontend address; no secrets in the repository.
7. **Diagrams** (replaces full UML and DFD). Draw only three: the architecture diagram, one request-flow diagram, and the alert status diagram (Active, Updated, Resolved).
8. **Message states.** Define sent, delivered and acknowledged as separate states. Only acknowledgement is shown as confirmed.
9. **Mock data.** Create `mock-data.json` that matches the contract exactly, so both interfaces can be built before the backend exists.

**Done when:** the architecture, schema, contract and mock data are written, reviewed together and agreed. Field names must not change afterward without telling everyone.

---

## Phase 7: UI/UX (Full)

1. **User personas.** Two: the campus administrator (calm, needs overview and control) and the student (stressed, needs the key instruction immediately).
2. **User flows.**
   - Student: login, see active alert, read instructions, acknowledge, view updates, view history.
   - Admin: login, create alert, publish, monitor acknowledgements, post update, resolve, view audit.
3. **Wireframes.** Student: login, active alert, updates feed, history, emergency contacts. Admin: login, create alert, active incidents, incident detail, audit.
4. **Mockups.** Higher-fidelity versions of the key screens only: student active alert, admin create form, admin incident detail.
5. **Design system.**
   - Severity: Critical red, High orange, Medium yellow, Informational blue, always with an icon and a text label.
   - One sans-serif font, a consistent spacing scale, tap targets of at least 44 px.
   - Reusable components: alert card, severity badge, status badge, primary button, timeline item.
6. **Prototype.** Build the frontends on mock data. This is the clickable prototype, and it becomes the real interface later.
7. **Usability testing.** Show the prototype to 2 or 3 people. Ask them to acknowledge an alert as a student and publish an alert as an admin, without help. Note where they hesitate and fix the biggest problems.

**Done when:** both flows can be completed on mock data and the key problems from the usability test are fixed.

---

## Phase 8: Setup (Full)

1. **Git repo and branching strategy.** One repository. `main` is always deployable. One branch per person, merged at milestones.
2. **Folder structure.** `student/`, `admin/`, `backend/`, `infra/`, `docs/`, plus `contract.md` and `mock-data.json`.
3. **Environments.** Two only: `dev` (daily work and staging) and `prod` (demo). Name each AWS resource with its environment. A separate staging environment is skipped.
4. **Install dependencies.** Node and npm for the frontends, Python virtual environment for the backend, AWS CLI configured for the chosen region.
5. **Linting and formatting.** ESLint and Prettier for the frontends, Ruff or Black for Python.
6. **`.env` and config management.** Commit `.env.example` with every variable (API URL, Cognito IDs, region, mock switch). Share real values privately. Never commit secrets.
7. **Create the cloud resources** (added step).
   - Cognito user pool, app client, groups, and demo users (2 admins, about 20 students across zones).
   - DynamoDB tables with seed data, including each student's zone and the emergency contacts.
   - SNS topic with the team's emails subscribed and every subscription confirmed.
   - API Gateway routes from the contract, with the authorizer and CORS enabled.
   - One IAM role per function.
8. **Shared API client** (added step). A single module that reads the API URL from `.env` and can switch between mock data and the real API.
9. **Verify the setup.** A demo user can log in, a test message reaches the subscribed email, and everyone can run their part locally.

**Done when:** everyone can run their part locally, and the cloud IDs and API URL have been shared.

---

## Phase 9: Development (Full)

Build in this order. Each layer works on its own against the contract first.

1. **Database setup and seed data** (replaces migrations). Tables are created and loaded; any schema change is made in the table definition and the seed file.
2. **Backend logic and APIs.** All eight functions from Phase 6, including the notification publish wrapped in try/catch and an audit entry for every state change.
3. **Authentication and authorization.** Login through Cognito on both apps, token sent on every request, role check inside every admin function, redirect to login on 401.
4. **Frontend UI.** Student app and admin app screens from Phase 7, with the shared components built first.
5. **API integration.** Compare real responses with the contract and mock data, fix mismatches, switch the mock flag off, and add 5-second polling (paused when the tab is hidden).
6. **Error handling and validation.** One error shape across the API; clear messages in the interface; validation of required fields, severity and zones.
7. **Standout features** (added step), in priority order:
   1. Zone-based targeting with correct targeted counts
   2. Incident timeline
   3. Audit trail view
   4. Notification status (sent or failed)
   5. Alert templates (fire, medical, weather)
   6. Campus map (optional)
   7. Re-notify unacknowledged (optional)
8. **Unit tests alongside the code.** Backend handlers must have tests for the normal case, wrong role, invalid input, missing alert and duplicate acknowledgement. Frontend tests are light.
9. **Code reviews and PRs.** Every merge to `main` is reviewed by a second person. Keep reviews short.
10. **Milestone reviews** (replaces sprint reviews). A short meeting every few hours: what is done, what is blocked, and any contract change. Announce contract changes before committing them.

**Milestone 1:** the backend passes its tests and both apps run every screen on mock data.
**Milestone 2:** on the deployed `dev` site, an admin creates an alert, a student in that zone sees it, acknowledges, the admin count updates, and the admin posts an update and resolves.

**Done when:** Milestone 2 is reached and the standout features that are not cut are working.

---

## Phase 10: Testing (Full)

1. **Freeze features.** After this point only bug fixes are allowed (Milestone 3).
2. **Write test cases.** Derive them from the requirements. Each case names the requirement it checks, the steps and the expected result. Assign each to a tester who did not build that feature.
3. **Unit testing.** Rerun the backend handler tests after every fix.
4. **Integration testing.** Call every endpoint (Postman or curl) as admin, as student and with no token, and check the status codes and the error format.
5. **System testing.** Run the full demo scenario end to end, including a student in a different zone who must see nothing.
6. **Failure testing** (added step). Force an SNS failure (the alert must still be stored and shown), send invalid input, request a missing alert, acknowledge twice, and acknowledge a resolved alert.
7. **Performance and load testing** (light). Measure the time from publishing to a student seeing the alert (target about 10 seconds) and send about 20 simultaneous acknowledgements to confirm nothing breaks.
8. **Security testing.**
   - A student calling any admin endpoint gets 403.
   - A request without a token gets 401.
   - A student never sees an alert for another zone.
   - No function has more permissions than it needs.
9. **Usability and compatibility testing** (added step). Check the student view on a phone-sized screen and a slow connection, in Chrome, Edge and Firefox, and confirm that severity is readable without color.
10. **UAT.** Two people outside the team complete the student and admin flows without help.
11. **Bug fixing and regression testing.** Keep a bug list with severity, owner and status. The owner fixes each bug and someone else retests it, then reruns the checklist.
12. **Three clean runs.** The full demo scenario runs three times in a row with no errors.

**Done when:** every test case passes or has an accepted workaround, and the three clean runs are complete.

---

## Phase 11: CI/CD (Light)

1. **Build pipeline.** Connect Amplify to the repository so every merge to `main` builds and deploys the frontends. Add a GitHub Actions workflow that runs lint and build on every pull request.
2. **Automated tests in the pipeline.** Run the backend unit tests in the same workflow.
3. **Containerization (Docker): Skip.** Lambda is deployed as a zip file, so containers are not needed. Listed under Future work.
4. **Auto-deploy to staging.** A merge deploys to the `dev` environment automatically. A small script packages and updates each Lambda function.
5. **Manual approval for prod.** Production is deployed only after the team lead approves, by running the same script against `prod`.
6. **Pipeline check.** Open a pull request with a deliberate lint or test error and confirm that the pipeline blocks it.

If time is very short, do steps 1 and 4 only and deploy the backend manually.

**Done when:** a pull request triggers the checks, a merge deploys to `dev`, and production needs manual approval.

---

## Phase 12: Deployment (Full)

1. **Provision the cloud.** Production API stage, functions, tables and Cognito settings in the chosen region.
2. **Domain and DNS.** Use the address Amplify provides. A custom domain is optional.
3. **SSL.** HTTPS is provided automatically by Amplify and API Gateway.
4. **Environment variables and secrets.** Set them in Lambda and Amplify. Nothing secret goes into the repository.
5. **Data setup in prod** (replaces database migration). Run the seed script to load users, zones and contacts. Confirm no test alerts are left.
6. **Deploy to staging and verify.** Deploy to `dev` and check every endpoint and screen.
7. **Deploy to production.** Tag the release, then deploy the backend and both frontends after approval.
8. **Smoke testing.** From a clean browser and a second device, run the full demo scenario once as admin and once as student.
9. **Pre-demo checks** (added step). Confirm every SNS subscription is still active, reset the demo data, and export a backup of the tables.
10. **Rollback plan.** Redeploy the previous tagged release and restore the backup export.

**Done when:** the production site works from a clean browser on a different device (Milestone 4).

---

## Phase 13: Monitoring (Light)

1. **Logging.** CloudWatch log groups for every function. Each function logs the action, alert id, user id and result so problems can be searched during a demo.
2. **Error tracking.** Use CloudWatch log search. A tool such as Sentry is listed under Future work.
3. **Uptime and performance monitoring.** A small CloudWatch dashboard (requests, errors, latency) and a manual check of the live site and API before every rehearsal and demo.
4. **Alerts.** An alarm on function errors and API 5XX responses that emails the team.
5. **Analytics** (light). Record alerts created, acknowledgement rate and response times during testing and rehearsals. These numbers go into the pitch.
6. **Backups.** Point-in-time recovery on the tables, plus the export from Phase 12.
7. **Tighten permissions.** Remove any permission that the logs and tests show is not used.

**Done when:** a forced error produces a log entry and an alarm email.

---

## Phase 14: Documentation (Light)

1. **README.** Problem, features, architecture, stack, setup steps, configuration, API overview, demo scenario, limitations and team.
2. **API docs.** The final `contract.md`, with a request, response and error example for every endpoint.
3. **Architecture docs.** The architecture diagram, request flow, data model, security design and the reason each AWS service was chosen.
4. **User manual.** One page per role: the student manual (log in, read an alert, acknowledge, see updates and history) and the admin manual (create an alert, monitor acknowledgements, post updates, resolve, read the audit log).
5. **Deployment guide.** The steps to deploy, the environment variables needed, and the rollback plan.

**Done when:** every document exists in the repository and has been read by someone other than its author.

---

## Phase 15: Demo and Presentation (Full, added phase)

1. **Demo script.** Admin logs in, creates a Critical alert for one zone, a student in that zone sees it, acknowledges, the count updates, a student in another zone sees nothing, the admin posts an update, resolves, and shows the audit log.
2. **Presentation deck.** Problem, users, solution, differentiator, live demo, architecture, limitations, future work, with the survey quotes from Phase 2.
3. **Technical answers.** Prepare short answers on why each AWS service was chosen, how the system scales, the cost at small scale, and how security and reliability are handled.
4. **Honest limitations.** Sent is not delivered and delivered is not acknowledged; polling is used instead of push; email only; simulated data; no integration with real campus systems.
5. **Backup recording.** Record the full demo flow as a video.
6. **Rehearsals.** At least two full runs with a different presenter each time, including judge questions and one simulated failure.
7. **Fallback plan.** If the live demo fails, switch to the recording immediately and continue the talk.

**Done when:** the demo is rehearsed twice, the deck is finished and the backup recording exists.

---

## Phase 16: Maintenance (Light)

1. **Collect feedback** from judges, test users and the team.
2. **Bug fixes and patches.** Triage known bugs by severity and fix the most important first.
3. **Security updates.** Keep dependencies and runtime versions up to date and review permissions regularly.
4. **Performance optimization.** Review response times and function duration, and consider moving from polling to push.
5. **New feature planning, then back to Phase 1.** Candidate features:
   - WebSocket or push-based live updates
   - SMS and push channels
   - Multilingual alerts
   - Offline-friendly student view
   - Response-time analytics
   - Integration with campus identity and location systems
   - Docker and a full CI/CD pipeline
   - Error tracking with Sentry

**Done when:** feedback is collected, known bugs are triaged and the next version has a scope.

---

## What changed from the standard model

| Change | Reason |
|---|---|
| Added Phase 15, Demo and Presentation | A hackathon is judged on the demo and the explanation as much as the code |
| Replaced legal and compliance check with a responsible-use check | The prototype uses fictional data and makes no real emergency claims |
| Replaced sprints with four milestones | Two days is too short for sprints |
| Replaced budget with a cost check | Services are on the free tier |
| Replaced full UML and DFD with three diagrams | Enough to explain the system without spending hours |
| Added mock data and a shared API client | Lets the frontend and backend be built in parallel |
| Added cloud resource creation to Setup | Cloud setup is the main dependency for integration |
| Added standout features and failure testing | These are what set the project apart and make the demo reliable |
| Added feature freeze and three clean runs | Prevents last-minute breakage |
| Replaced database migrations with seed data | There are no schema migrations in a 2-day prototype |
| Removed Docker, Sentry and a separate staging environment | Not needed for a serverless prototype; listed as future work |
| Kept every other phase and step | They apply as they are |
