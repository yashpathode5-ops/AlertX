# Phase 1, Step 3: Stakeholders and User Roles

| Stakeholder | Role in system | Needs |
|---|---|---|
| Campus emergency administrator | **Primary user.** Operates the system | Publish alerts, target zones, track acknowledgements, post updates, resolve |
| Students | **Secondary user.** Consume and acknowledge | Fast, clear alerts and instructions relevant to their location |
| Faculty and staff | Secondary user | Receive alerts, guide students, acknowledge |
| Security and emergency personnel | Secondary user | Monitor incident status and acknowledgement progress |
| Campus administration | Observer | Visibility into incidents and response |

## System roles for the prototype
- `admin`: creates, updates and resolves alerts; views statistics and audit log
- `student`: views alerts for their zone, acknowledges, views history

## Key distinction
The administrator **operates** the system. Everyone else mainly **consumes information and acknowledges it**. This shapes two separate interfaces.

## Done when
Every user role has a defined set of needs and a matching system role.
