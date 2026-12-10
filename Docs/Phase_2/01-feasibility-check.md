# Phase 2, Step 1: Feasibility Check

| Type | Question | Assessment |
|---|---|---|
| Technical | Can every requirement be met with the chosen AWS services? | Yes. Cognito (auth), API Gateway and Lambda (logic), DynamoDB (data), SNS (notification), Amplify (hosting) cover all FRs |
| Time | Can the core be built in 2 days? | Yes, if the extras are cut by priority and work is parallelized against mock data |
| Skills | Is the team ready? | Team is new to AWS. Use managed services and build frontends on mocks while cloud is set up |
| Cost | Does it stay low? | Pay-per-use services, within free tier for demo traffic |
| Operational | Can it be demonstrated reliably? | Yes, with seeded data and a backup recording |

## Items to verify at the start
- AWS account access and region chosen
- Permission to create Cognito, DynamoDB, SNS, API Gateway, Lambda, Amplify
- Email addresses available for notification subscriptions
- Any hackathon constraints on allowed services

## Done when
No requirement is blocked by technology, time, skill or cost, or each blocker has a mitigation.
