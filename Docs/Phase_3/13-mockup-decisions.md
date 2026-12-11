# Phase 7, Gap 2: Mockup Design Decisions

This document records the layout and component choices made when building the high-fidelity prototype screens. It bridges the wireframe spec (`08-ui-ux-design.md`) and the implemented code in `student/src` and `admin/src`.

---

## Student App

### Login screen
- Centred card on a slate-50 background — neutral, not alarming before an emergency is confirmed.
- Red `🚨` icon and "Campus Emergency Hub" label sets the app's purpose immediately.
- Demo credentials pre-filled so a judge or reviewer can log in in one click.
- Error message uses `role="alert"` for screen reader accessibility.

### Alert List screen (Active / History tabs)
- Sticky header keeps the zone context pill visible while scrolling.
- Two tabs separate active emergencies from resolved history — avoids a student seeing a resolved fire alert and thinking it is still active.
- Each alert card has a **left coloured border** (4 px) keyed to severity: red = Critical, orange = High, yellow = Medium, blue = Informational. This gives an instant severity read without reading the badge.
- Severity badge and status badge are both shown on the card — badge uses icon + text label, never colour alone (accessibility requirement from the design system).
- A `✓ Acknowledged` label appears inline on the card once acknowledged — student can confirm their status at a glance from the list.
- Floating "Emergency Contacts" button at bottom-right is always accessible from the list screen without navigating away.

### Alert Detail screen
- Full-width severity banner at the top (red/orange/yellow/blue) is the highest-attention element on the page.
- Two content sections: "Situation" (white card, neutral) and "What you must do" (amber card, prominent). The amber box directly addresses the design requirement: *key information first — what happened, where, what to do*.
- Acknowledge button is full-width, 56 px tall, green — the single obvious action on the screen. After acknowledgement it changes to a confirmation state and cannot be tapped again.
- Resolved alerts hide the acknowledge button entirely — no dead interaction.
- Updates timeline uses a vertical line with blue dots. Newest updates shown first (reverse order) so the most current information is at the top.

### Emergency Contacts screen
- Simple list; each contact shows name, role label and a tappable `📞 number` button.
- Uses `<a href="tel:...">` so a real device dials directly.

---

## Admin App

### Login screen
- Dark (slate-800 icon background) — visually distinct from the student app to prevent role confusion.
- "Admin Control Panel" subtitle makes the purpose unambiguous.

### Active Incidents dashboard
- Dark slate-800 top bar conveys authority and control.
- Four summary cards at the top (Active, Total, Avg Ack Rate, Resolved) give an at-a-glance operational picture before looking at any individual incident.
- Acknowledgement progress bar on each incident card: `7/12` counter + a green progress bar — the admin's most important live metric.
- "+ New Alert" button placed top-right of the incident list, always visible — the primary admin action.
- Audit Log link in the header nav: one click from anywhere in the admin app.

### Create Alert screen
- Templates section at the top (Fire, Medical, Weather, Custom) — reduces keystrokes under pressure. Applying a template pre-fills title, message, and instructions; admin edits as needed.
- Severity selector uses full-colour bordered buttons, not a dropdown — makes the severity choice a deliberate, visual decision.
- Zones are multi-select pills — admin can target one zone, several, or campus-wide without a confusing checkbox grid.
- Submit button disabled until at least one zone is selected — prevents silent mis-configuration.
- After publish the app navigates back to the incident list and the new alert appears at the top.

### Incident Detail screen
- Two-column summary (Situation / Instructions) gives the admin a full picture at a glance.
- Acknowledgement progress section: three large numbers (Acknowledged, Pending, Targeted) + progress bar + pending user IDs. This is the admin's monitoring view.
- Post Update form is inline — admin types and submits without leaving the screen.
- "Mark Resolved" button opens a confirmation modal before committing — destructive action requires a second intentional step.
- Incident Timeline: chronological from creation downward, with coloured dots (red = created, blue = update, green = resolved). Visual history of the incident.

### Audit screen
- Action filter pills at the top let the admin narrow to a specific action type (create, update, resolve) quickly.
- Table layout (time / actor / action badge / alert ID) — data-dense but readable on a desktop viewport.
- Action badges use colour-coded background pills (red = create, blue = update, green = resolve) for fast scanning.

---

## Design system applied

| Token | Value | Used for |
|---|---|---|
| Critical | `bg-red-600` / `border-l-red-600` | Banner, border, badge |
| High | `bg-orange-500` / `border-l-orange-500` | Banner, border, badge |
| Medium | `bg-yellow-400` / `border-l-yellow-400` | Banner, border, badge |
| Informational | `bg-blue-500` / `border-l-blue-500` | Banner, border, badge |
| Active | `bg-green-100 text-green-700` | Status badge |
| Updated | `bg-blue-100 text-blue-700` | Status badge |
| Resolved | `bg-gray-100 text-gray-500` | Status badge |
| Font | Inter, system-ui fallback | All text |
| Tap target | ≥ 44 px height | All interactive elements |
| Max width (student) | 512 px (`max-w-lg`) | Mobile-first constraint |
| Max width (admin) | 1280 px (`max-w-5xl`) | Desktop-first layout |

---

## Done when
Every key screen has an implemented component that matches these decisions. Changes to any decision above must be recorded here before the code is changed.
