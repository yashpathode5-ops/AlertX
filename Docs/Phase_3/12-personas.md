# Phase 7, Gap 1: User Personas

Two personas drive every design decision in AlertX.

---

## Persona 1 — The Campus Administrator

**Name:** Kumar Singh  
**Role:** Campus Emergency Coordinator  
**Age:** 42  
**Location:** Admin Block, ground floor

### Context
Kumar is the person responsible when something goes wrong on campus. He monitors the situation from his desk, coordinates with security and facilities teams, and needs to get clear instructions to everyone affected — fast. He is not a developer; he expects the system to do what he says on the first try.

### Goals
- Publish an emergency alert in under 60 seconds.
- Know at a glance how many people have acknowledged.
- Post situation updates without losing the original alert.
- Formally resolve an incident once it is over.
- Review a full audit trail after every incident.

### Frustrations
- Existing tools require too many steps to publish a simple alert.
- No way to confirm who actually received and read the alert.
- Updates overwrite or replace the original — no incident timeline.
- No record of who did what, in case of a review.

### Design implications
- The dashboard shows the acknowledgement count prominently — not buried.
- One-click resolve with a confirmation step (destructive action).
- Templates for the three most common incident types reduce typing under pressure.
- The audit log is always one click away from the incident list.
- Calm, dark interface (slate-800 header) signals control, not alarm.

---

## Persona 2 — The Student

**Name:** Asha Patel  
**Zone:** Lab Block  
**Age:** 20  
**Location:** Second-floor computer lab

### Context
Asha is in the middle of a lab session when an emergency alert arrives. She is stressed. She does not know if she is in danger. She needs one clear answer immediately: *what is happening and what should I do right now?* She is on her phone, possibly in a noisy environment, possibly moving already.

### Goals
- See what is happening immediately — no hunting through menus.
- Know exactly what to do in one sentence.
- Confirm she is safe with a single tap.
- Check for updates without having to reload manually.
- Find emergency contact numbers fast if needed.

### Frustrations
- Alert emails go to spam or arrive minutes late.
- Generic broadcast messages that do not apply to her zone confuse her.
- No way to signal back that she received and acted on the alert.
- Resolved alerts still look active — no visual difference.

### Design implications
- The severity banner is the first thing on screen, full-width and colour-coded.
- Instructions are in a prominent amber box — visually distinct from the situation summary.
- The Acknowledge button is large (full-width, green), one tap from any alert.
- Active and history tabs separate current emergencies from resolved ones.
- Mobile-first layout: max-width 512 px, all tap targets ≥ 44 px.
- Severity is communicated by colour **and** icon **and** text label — never colour alone.

---

## Done when
Both personas are referenced in design decisions. Any new screen or component should answer: does this serve Kumar's need for control or Asha's need for speed and clarity?
