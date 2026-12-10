# Phase 2, Step 10: Version Control and Working Rules

## Repository layout
```
/student    student web app
/admin      admin web app
/backend    Lambda functions and local test scripts
/infra      infrastructure notes, templates, seed data
/docs       these markdown files and diagrams
contract.md API contract
```

## Git rules
- `main` is always deployable
- One branch per person, for example `feat/student-ui`
- Small commits with clear messages
- Pull often; merge to `main` at checkpoints
- Do not edit another owner's folder without telling them

## Configuration
- One `.env.example` listing required variables (API base URL, Cognito IDs, region)
- No secrets or credentials in the repository

## Definition of done
A task is done when:
1. It works on the deployed site
2. It matches the API contract
3. Someone other than the author has tested it

## Communication
- A short sync every few hours: done, blocked, contract changes
- Any contract change is announced to everyone before it is committed

## Exit gate for Phase 2
Scope, priorities, stack, risks, work breakdown and repository are ready.
