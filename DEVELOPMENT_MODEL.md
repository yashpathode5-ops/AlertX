# Development Model: Campus Emergency Alert Hub

An iterative, contract-first model with ten phases, from idea to demo. Each phase has a goal, ordered steps, deliverables and an **exit gate**. A phase is finished only when its exit gate is met, regardless of how long it took.

## Overview

| # | Phase | Goal |
|---|---|---|
| 1 | Idea and Requirement Analysis | Understand the problem and define what the system must do |
| 2 | Planning and Scope | Decide what is built, with what, and how work is controlled |
| 3 | System Design | Define how the system works so parts can be built in parallel |
| 4 | Environment Setup | Prepare repository, cloud resources and local tooling |
| 5 | Parallel Development | Build every layer independently against the contract |
| 6 | Integration | Connect the layers and get the happy path working on AWS |
| 7 | Advanced Features | Add the differentiating features by priority |
| 8 | Testing and Hardening | Verify requirements, fix defects, freeze features |
| 9 | Deployment | Release a stable build to production |
| 10 | Demo and Presentation | Prepare to show and defend the system |

## Principles
- **Contract first:** agree on the API contract and data model before building
- **Mocks unblock everyone:** build each layer against mock data, then connect
- **Core before extras:** a working core beats a broken extra
- **Integrate early:** expose CORS, token and permission problems sooner
- **Feature freeze:** after Phase 8 begins, only bug fixes
- **Honesty:** sent, delivered and acknowledged are separate states

## Checkpoints
1. **Checkpoint 1 (end of Phase 5):** each layer works alone
2. **Checkpoint 2 (end of Phase 6):** the happy path works end to end on AWS
3. **Checkpoint 3 (start of Phase 8):** feature freeze
4. **Checkpoint 4 (end of Phase 10):** deployed, rehearsed, backup recorded

## If time runs short
Cut in this order: campus map, then escalation, then templates, then audit view. Never cut Phase 8.

---

## Phase 1: Idea and Requirement Analysis

**Goal:** understand the problem and define exactly what the system must do.

1. **Write the problem statement.** During a campus emergency there is no single, reliable way to send instructions, confirm who received them, and coordinate updates.
2. **Define objectives and expected outcomes.** Authorized publication, zone targeting, acknowledgement tracking, organized updates, traceable actions, each with a success measure.
3. **Identify stakeholders and user roles.** Administrator (primary user), students, faculty and staff, security personnel. Map them to system roles `admin` and `student`.
4. **Research existing solutions and survey users.** Compare existing campus alert and emergency management tools on notification, acknowledgement, escalation and incident tracking. Interview 3 to 5 students or staff.
5. **Document root causes and current limitations.** Fragmented channels, no acknowledgement tracking, no zone targeting, no incident timeline, no audit trail.
6. **State the differentiator.** One interface combining authorized publication, zone targeting, acknowledgement monitoring and incident updates. A product direction, not a claim of uniqueness.
7. **Write functional requirements** (FR-01 to FR-16): login, roles, alert creation, severity, targeting, notification, student view, acknowledgement, admin counts, updates, status, resolution, history, audit log, failure handling, emergency contacts.
8. **Write non-functional requirements** (NFR-01 to NFR-13): security, performance, reliability, data integrity, scalability, availability, usability, accessibility, observability, maintainability, cost, compatibility.
9. **Record assumptions and constraints.** 2-day timeline, small team, AWS prototype, simulated emergency, email via SNS, no real campus integration.

**Deliverables:** problem statement, objectives, roles, research notes, root-cause table, differentiator, requirements lists, constraints.
**Exit gate:** problem, users, requirements, differentiator and constraints are documented and agreed.

---

## Phase 2: Planning and Scope

**Goal:** decide what will be built, with what, and how the work is controlled.

1. **Run a feasibility check.** Technical (can the services meet every requirement), time, skills, cost, and operational reliability of the demo.
2. **Define scope.** In scope: login, roles, alerts, severity, zones, student view, acknowledgement, dashboard, updates, resolution, audit trail. Out of scope: SMS or push, real campus integration, multilingual alerts, analytics, offline mode.
3. **Prioritize features** into Core, Standout, Optional and Future work, and set the cut order.
4. **Write user stories** with acceptance criteria for students and administrators.
5. **Define the role-permission matrix** for every action and role.
6. **Select the technology stack** with a reason for each service: React, Vite, Tailwind, Amplify, API Gateway, Lambda (Python), DynamoDB, Cognito, SNS, CloudWatch, polling for live updates.
7. **Choose the development methodology.** Iterative and contract-first, with the four checkpoints above.
8. **Build the risk register** with likelihood, impact and mitigation for each risk.
9. **Break down the work** into components (auth, alert management, acknowledgement, student interface, admin dashboard, notification, data layer, deployment, monitoring, testing, demo) with an owner and dependency order for each.
10. **Set up version control and working rules.** One repository with `student`, `admin`, `backend`, `infra` and `docs` folders, a branch per person, `.env.example`, a definition of done, and a communication rhythm.

**Deliverables:** scope document, prioritized feature list, user stories, permission matrix, stack decision, risk register, work breakdown, repository.
**Exit gate:** scope, priorities, stack, risks, work breakdown and repository are ready.

---

## Phase 3: System Design

**Goal:** define how the system works before building it, so parts can be developed in parallel.

1. **Design the architecture.** User interfaces, Amplify, API Gateway with authorizer, Lambda, DynamoDB, SNS, CloudWatch. Draw the diagram.
2. **Document the request flows.** Admin publishes an alert, student sees and acknowledges, admin monitors and resolves.
3. **Design the data model.** Tables `Alerts`, `Acks`, `Users`, `AuditLog`, with keys and attributes, and the fixed zone list.
4. **Design the API.** Endpoints, request and response JSON, status codes and one error format, recorded in `contract.md`.
5. **Define the alert lifecycle and states.** Active, Updated, Resolved; severity levels; sent, delivered and acknowledged kept separate.
6. **Design security.** Cognito groups, authorizer on every route, role checks in functions, least-privilege IAM, input validation, restricted CORS.
7. **Design the backend.** One function per endpoint, shared helpers for auth, responses, validation and audit, notification failure isolated, local test scripts.
8. **Design the UI and UX.** User flows, wireframes for every screen, severity colors with icons and labels, typography, spacing, components, accessibility rules.
9. **Create mock data** matching the contract exactly, with a switch between mock and real API.
10. **Design the tests.** Acceptance criteria and test cases mapped to each requirement.
11. **Review the design.** Field names identical everywhere, every requirement covered, nothing outside scope.

**Deliverables:** architecture diagram, data model, `contract.md`, wireframes, design guidelines, `mock-data.json`, test cases.
**Exit gate:** all design artifacts are complete, reviewed and agreed. Development starts only after this.

---

## Phase 4: Environment Setup

**Goal:** make sure every person can build, run and test their part, and that cloud resources exist.

1. **Confirm AWS access and region.** Choose one region for everything and verify permissions for all required services.
2. **Scaffold the frontend.** Vite, React and Tailwind projects for `student` and `admin`, routing, and a shared API client that reads its base URL from `.env` and supports the mock switch.
3. **Create the authentication resources.** Cognito user pool, app client, groups `admin` and `student`, and demo users (2 admins, about 20 students spread across zones).
4. **Create the database tables.** `Alerts`, `Acks`, `Users`, `AuditLog` with on-demand capacity, and load seed data including each student's zone.
5. **Create the notification topic.** SNS topic, add email subscribers, and confirm every subscription now.
6. **Create the API skeleton.** API Gateway routes from the contract, Cognito authorizer, CORS enabled, placeholder responses.
7. **Create IAM roles.** One role per Lambda with only the permissions it needs.
8. **Set up the backend project.** Folder layout, shared helpers, dependencies, and a local test script that calls each handler with a sample event.
9. **Share configuration.** Publish the API URL, Cognito IDs, table names, SNS topic ARN and region through `.env.example` and a private channel. Never commit real secrets.
10. **Verify the setup.** Everyone runs their part locally, a demo user can log in, and a test message reaches the subscribed email.

**Deliverables:** running scaffolds, cloud resources, seed data, shared configuration, local test harness.
**Exit gate:** everyone can run their part locally, and all cloud IDs and URLs have been shared.

---

## Phase 5: Parallel Development

**Goal:** each layer works on its own, built against the contract and mock data.

1. **Build the shared backend helpers.** Token claim reader, `require_admin`, response builder with CORS headers, validators, audit writer.
2. **Build the alert functions.** Create (with SNS publish inside try/catch), list, get, add update, resolve.
3. **Build the acknowledgement and statistics functions.** One acknowledgement per alert and user, reject if resolved, compute targeted, acknowledged and pending.
4. **Build the audit function** and make every state change write an audit entry.
5. **Test backend locally.** Cover happy path, wrong role, invalid input, missing alert, duplicate acknowledgement.
6. **Build the student interface on mock data.** Login, active alert screen with severity banner and instructions, acknowledge button, updates feed, history, emergency contacts.
7. **Build the admin interface on mock data.** Login, create-alert form, active incidents list, acknowledgement progress, timeline, post update, resolve.
8. **Build shared UI components and styles.** Alert card, severity badge, status badge, timeline item, buttons, loading and empty states.
9. **Deploy functions as they become ready.** Attach each Lambda to its route and verify it with a direct request.
10. **Hold regular syncs.** Report done, blocked, and any contract change before it is committed.

**Deliverables:** tested backend, working student UI and admin UI on mocks, deployed functions.
**Exit gate (Checkpoint 1):** each layer can be demonstrated alone, and the backend passes local tests.

---

## Phase 6: Integration

**Goal:** the happy path works end to end on AWS.

1. **Align field names.** Compare frontend expectations with real backend responses and fix mismatches against the contract.
2. **Wire authentication.** Connect Cognito login to both apps, store the token, send it on every request, handle expiry and redirect on 401.
3. **Replace mocks with the real API** in both frontends using the environment switch.
4. **Add polling.** Student alert list and admin statistics refresh every 5 seconds, paused when the tab is hidden.
5. **Fix CORS, token and permission errors.** Check CloudWatch logs for each failing call.
6. **Deploy the frontends** to Amplify with environment variables set.
7. **Run the happy path on the deployed site.** Admin logs in, creates an alert, student sees it, acknowledges, admin count updates, admin posts an update and resolves.
8. **Log and triage defects.** Fix blockers immediately, schedule the rest.

**Deliverables:** deployed apps connected to the real backend.
**Exit gate (Checkpoint 2):** the full happy path works on the deployed site.

---

## Phase 7: Advanced Features

**Goal:** add the features that set the project apart, in priority order. Anything unfinished is cut, not carried forward.

1. **Zone-based targeting.** Students receive only their zone and campus-wide alerts; targeted counts per alert are correct.
2. **Incident timeline polish.** Updates in order with time and author, status changes visible.
3. **Audit trail view.** Admin table of actions with filter by alert.
4. **Alert templates.** Fire, medical and weather presets that prefill the create form.
5. **Notification status.** Show sent or failed on the alert and keep it separate from acknowledgement.
6. **Student experience polish.** Zone-filtered view, severity styling, loading and empty states, accessibility pass (contrast, tap targets, text labels).
7. **Campus map (optional).** Simple SVG with the affected zone highlighted.
8. **Escalation (optional).** "Re-notify unacknowledged" action using the pending list.
9. **Observability.** CloudWatch log groups, a small dashboard and an alarm on Lambda errors.
10. **Tighten IAM.** Remove unneeded permissions from each function.

**Deliverables:** zone targeting, timeline, audit view, templates, notification status, monitoring, optional extras.
**Exit gate:** zone targeting works end to end, and timeline and audit show real data.

---

## Phase 8: Testing and Hardening

**Goal:** verify every requirement and make the demo reliable, then freeze features.

1. **Prepare the test checklist** from the Phase 3 test cases and assign each to a tester other than its author.
2. **Test functional requirements.** Login, roles, creation, severity, targeting, acknowledgement, statistics, updates, resolution, history, contacts.
3. **Test security.** Student calling admin endpoints (403), requests without a token (401), wrong-zone access, tampered request bodies.
4. **Test failure handling.** SNS failure, invalid input, missing alert id, duplicate acknowledgement, acknowledging a resolved alert.
5. **Test usability and compatibility.** Phone-sized screen, slow connection, major browsers, acknowledge in two taps, readable severity without color.
6. **Test performance.** A new alert appears for students within about 10 seconds.
7. **Triage and fix defects.** Fix by severity; retest each fix.
8. **Declare feature freeze.** From this point only bug fixes.
9. **Repeat the full demo scenario** three times in a row without errors.

**Deliverables:** completed test log, defect list with status, frozen build.
**Exit gate (Checkpoint 3):** all test cases pass or have an accepted workaround, and the full scenario runs three times cleanly.

---

## Phase 9: Deployment

**Goal:** release a stable, verified build to production.

1. **Freeze the release.** Merge the final tested code to `main`; tag the release.
2. **Deploy the backend.** Final Lambda versions and API Gateway stage, with the authorizer and CORS confirmed.
3. **Set production configuration.** Environment variables for functions and for Amplify point to production resources in the chosen region.
4. **Deploy the frontends** from `main` through Amplify.
5. **Reset demo data.** Clear test alerts, reseed users and zones, confirm every SNS subscription is still active.
6. **Run a smoke test** on the live URLs from a clean browser and a second device, once as admin and once as student.
7. **Check monitoring.** Confirm logs are flowing and the error alarm is active.
8. **Back up the data.** Export the DynamoDB tables.
9. **Record release notes.** Live URLs, demo accounts, known issues, and a rollback plan (redeploy the previous tag).

**Deliverables:** live system, release tag, backup, release notes.
**Exit gate:** the deployed site works from a clean browser on a different device.

---

## Phase 10: Demo and Presentation

**Goal:** show the system convincingly and defend it honestly.

1. **Write the demo script.** Admin login, create Critical alert for one zone, student sees it, acknowledge, count updates, other-zone student sees nothing, post update, resolve, audit log.
2. **Build the presentation.** Problem, users, solution, differentiator, demo, architecture, limitations, future work, with student quotes from Phase 1.
3. **Prepare the architecture slide and service rationale.** Why each AWS service was chosen.
4. **Prepare answers on scalability and cost.** Serverless scaling, on-demand database, pay-per-use pricing, WebSockets for scale.
5. **Prepare answers on security and reliability.** Role enforcement, least privilege, audit log, notification failure isolation.
6. **State limitations honestly.** Sent is not delivered, delivered is not acknowledged; polling; email only; simulated data.
7. **Record a backup demo video** of the full flow.
8. **Rehearse at least twice** with different presenters, including judge questions and a simulated failure.
9. **Prepare the fallback plan.** If the live demo fails, switch to the recording and seeded screenshots without hesitation.

**Deliverables:** demo script, slides, backup recording, prepared answers.
**Exit gate (Checkpoint 4):** a rehearsed demo, a finished deck and a backup recording.

---

## Phase Dependency Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7 → Phase 8 → Phase 9 → Phase 10
                                           ↑            ↑
                              parallel layers      Checkpoint 2:
                              on mocks             happy path on AWS
```

## Definition of Done (applies to every task)
1. It works on the deployed site
2. It matches the API contract
3. Someone other than the author has tested it
