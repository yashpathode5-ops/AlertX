# Phase 2, Step 7: Development Methodology

## Approach
Iterative and incremental, with the core delivered first and extras added by priority.

## Contract-first
Before building, agree on the API contract and data model. Each layer is built against mock data and connected later.

## Cycle
1. Define the contract and mock data
2. Build each layer independently
3. Integrate end to end
4. Add standout features by priority
5. Test, freeze features, deploy, rehearse

## Principles
- A working core beats a broken extra
- Integrate early to expose CORS, token and permission problems
- Feature freeze before the final test pass
- Fixes only after freeze

## Checkpoints
- **Checkpoint 1:** each layer works alone
- **Checkpoint 2:** happy path works end to end on AWS
- **Checkpoint 3:** feature freeze, full test pass
- **Checkpoint 4:** deployed, rehearsed, backup recorded

## Done when
Every phase has a goal, an exit gate and a checkpoint.
