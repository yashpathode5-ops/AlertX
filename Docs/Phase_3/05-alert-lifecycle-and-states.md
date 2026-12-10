# Phase 3, Step 5: Alert Lifecycle and States

## Incident status
```
Active ──(update posted)──> Updated ──(resolve)──> Resolved
Active ──(resolve)────────────────────────────────> Resolved
```
- `Active`: published, no updates yet
- `Updated`: at least one update posted
- `Resolved`: closed; remains visible in history

Resolved is final. A resolved alert cannot receive updates or acknowledgements.

## Message states (kept separate)
| State | Meaning | How known |
|---|---|---|
| Sent | The system handed the message to SNS | `notifyStatus` in the alert |
| Delivered | The channel confirmed delivery, where supported | Only claimed if the channel reports it |
| Acknowledged | The recipient confirmed in the app | Row in Acks |

## Why this matters
Sending is not delivery, and delivery is not acknowledgement. The dashboard only shows acknowledgement as a confirmed fact.

## Severity levels
| Level | Use |
|---|---|
| Critical | Immediate danger to life |
| High | Serious situation requiring prompt action |
| Medium | Important, not immediately dangerous |
| Informational | Awareness only |

## Done when
Every status transition has a defined trigger and role.
