# Phase 2, Step 8: Risk Register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | Very short timeline | High | High | Core first, cut extras by priority |
| 2 | Team new to AWS | High | Medium | Managed services, mocks, learn as needed |
| 3 | CORS or token errors at integration | High | Medium | Integrate early, shared API client |
| 4 | IAM permission errors in Lambda | Medium | Medium | Grant each function exactly what it needs, check logs |
| 5 | SNS email subscription not confirmed | Medium | Medium | Subscribe and confirm at setup |
| 6 | Frontend and backend field mismatch | Medium | Medium | Contract and mock data, review at integration |
| 7 | Live demo failure | Medium | High | Seeded data, backup recording |
| 8 | Wrong AWS region or environment variable | Medium | Medium | One region, one shared config file |
| 9 | Scope creep | Medium | High | Scope control rule, cut order |
| 10 | Overstating notification delivery | Low | Medium | Keep sent, delivered and acknowledged as separate states |

## Done when
Every high-impact risk has a mitigation.
