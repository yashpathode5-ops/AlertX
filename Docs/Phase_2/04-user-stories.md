# Phase 2, Step 4: User Stories

## Student
- As a student, I want to see alerts relevant to my area so that I know what to do.
- As a student, I want clear instructions on the alert so that I can act quickly.
- As a student, I want to acknowledge an alert in a couple of taps so that the administrator knows I received it.
- As a student, I want to see incident updates so that I know the current situation.
- As a student, I want to see past resolved alerts so that I can review what happened.

## Administrator
- As an admin, I want to create an alert with a severity so that people understand how urgent it is.
- As an admin, I want to target a zone so that only affected people are notified.
- As an admin, I want to see acknowledged and pending counts so that I can judge who still needs follow-up.
- As an admin, I want to post updates so that everyone gets one consistent story.
- As an admin, I want to resolve an incident so that people know it is over.
- As an admin, I want an audit log so that actions are traceable.

## Acceptance criteria example
**Story:** student acknowledges an alert
- Given an active alert in the student's zone
- When the student taps Acknowledge
- Then the acknowledgement is stored once, the button shows "Acknowledged", and the admin count increases by one

## Done when
Every functional requirement is covered by at least one story.
