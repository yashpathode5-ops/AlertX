# Phase 3, Step 2: Request Flow

## Flow A: Admin publishes an alert
1. Admin logs in; Cognito returns a token containing the `admin` group
2. Admin submits the create-alert form
3. Frontend calls `POST /alerts` with the token
4. API Gateway validates the token
5. Lambda checks the group is `admin`, validates input
6. Lambda stores the alert (status `Active`) in DynamoDB
7. Lambda writes an audit entry
8. Lambda publishes to SNS (failure is caught and recorded, not fatal)
9. Lambda returns the stored alert

## Flow B: Student sees and acknowledges
1. Student logs in; token contains the `student` group
2. Student app polls `GET /alerts?status=active` every 5 seconds
3. Lambda looks up the student's zone and returns campus-wide and matching-zone alerts
4. Student taps Acknowledge; frontend calls `POST /alerts/{id}/ack`
5. Lambda stores one acknowledgement per alert and user (duplicates ignored)

## Flow C: Admin monitors and resolves
1. Admin dashboard polls `GET /alerts/{id}/stats`
2. Admin posts an update via `POST /alerts/{id}/updates` (status becomes `Updated`)
3. Admin resolves via `POST /alerts/{id}/resolve` (status becomes `Resolved`)
4. Every change writes an audit entry

## Done when
Each requirement FR-01 to FR-16 appears in at least one flow.
