# Phase 1, Step 9: Assumptions and Constraints

## Constraints
- 2-day timeline
- Team of 4
- Prototype deployed on AWS
- Must follow hackathon rules and AWS service constraints

## Assumptions
- Demonstration uses a **fictional, controlled** emergency scenario, not a real emergency protocol
- Zones, users and contacts are fictional demo data
- Email through SNS is the notification channel for the prototype
- Live updates use polling, not push
- Team is new to AWS, so managed services are preferred

## Out of scope for the prototype
- SMS or push notifications
- Integration with real campus systems
- Multilingual alerts, analytics, offline mode

## Known limitations to state honestly
- Sending a notification is not proof of delivery or receipt
- Polling is less efficient than WebSockets at large scale
- No guarantee of delivery on every channel

## Exit gate for Phase 1
Problem, users, objectives, requirements, differentiator and constraints are documented and agreed.
