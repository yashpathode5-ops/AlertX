# Phase 1, Step 8: Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Security | Admin-only actions are enforced on the server; every request is authenticated |
| NFR-02 | Security | Least-privilege permissions for every backend function |
| NFR-03 | Performance | A new alert is visible to students within about 10 seconds (5-second polling) |
| NFR-04 | Reliability | A notification failure never prevents the alert from being stored and shown |
| NFR-05 | Data integrity | Acknowledgement is idempotent; a duplicate is ignored |
| NFR-06 | Scalability | Use services that scale automatically; database on-demand |
| NFR-07 | Availability | Use managed cloud services with no servers to maintain |
| NFR-08 | Usability | Acknowledge in 2 taps or fewer; mobile-first layout |
| NFR-09 | Accessibility | High contrast; severity shown by text and icon, not color alone |
| NFR-10 | Observability | Central logs and an alarm on backend errors |
| NFR-11 | Maintainability | Frontend and backend separated by a written API contract |
| NFR-12 | Cost | Pay-per-use services, within free tier where possible |
| NFR-13 | Compatibility | Current Chrome, Edge, Firefox and mobile browsers |

## Done when
Each requirement has a way to verify it (test, inspection or demo).
