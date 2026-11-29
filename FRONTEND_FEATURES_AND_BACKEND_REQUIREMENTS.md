# Alert Bridge: frontend features and backend requirements

This document records what the frontend prototype does today, what is simulated, and what a backend phase must build before Alert Bridge could be used for real.

> **Status:** The frontend prototype is complete. There is no backend, no real authentication, no real dispatch, and no real email, SMS or push.
>
> **Affiliation:** Alert Bridge is not affiliated with, integrated with or endorsed by any Ghanaian emergency organisation. Real agency names appear only as *proposed participants*. Every organisation record, person, unit, phone number and incident in the app is fictional.

---

## 1. Completed frontend features

### 1.1 Public website

| Feature | Details |
| --- | --- |
| Home page | Hero photo; how reporting works; emergency categories; the five roles; a demonstration disclaimer |
| About | Project purpose, a "proposed participants" statement with no claim of affiliation, and photo credits with licences |
| How it works | Step-by-step flow from report to resolution, by role |
| Emergency information | Safety guidance per category. It contains no invented emergency numbers and tells users to contact local emergency services directly. |
| Contact | Validated form. On submit, a confirmation says the message is stored only in the demo. |
| Privacy and Terms | Plain-language prototype policies |
| Sign in, Register, Forgot password | Full validation, error states and success states. All simulated. |
| Demo role selection (`/demo`) | Five role cards with descriptions, scopes and the fictional identity for each |
| Responsive layout | Checked at 375px with no horizontal overflow |

### 1.2 Shared application features

- A separate sidebar, navigation and dashboard for each role.
- Role switching from the sidebar, and from the floating **Demo** panel.
- The Demo panel offers:
  - simulate offline;
  - simulate sync failure;
  - switch role;
  - reset demo data (with confirmation).
- An online/offline pill in the header, which also reacts to real browser `online` and `offline` events.
- Notifications pages for every role: filter, mark read, mark all read, open the linked record.
- Toast feedback for every action. No `alert()` is used anywhere.
- Confirmation modals for destructive actions.
- Empty states, loading states and error states.
- Leaflet maps:
  - incident and unit markers;
  - severity colours;
  - popups linked to records;
  - a notice when tiles cannot load.
- Charts with a table view for every chart.
- CSV export for incident lists. Situation reports export as text files.
- Accessibility: keyboard focus styles, labelled form controls, ARIA roles on tabs, radios and dialogs, and text that never relies on colour alone.

### 1.3 Public User (`/app`)

| Page | Features |
| --- | --- |
| Dashboard | Quick report button, active reports, outbox and draft counts, recent notifications, safety tips |
| Report Emergency (quick) | `/app/report`. Category tiles (including Building collapse), automatic GPS with a manual region/town fallback, urgency, optional description (typed or spoken through the browser speech API), up to three photos, and one large **SEND EMERGENCY REPORT** button. The result screen shows the reference, category, location, status and simulated routing (organisation and branch), plus a progress ladder: *saved on this device* › *submitted* › *received by an organisation*. "Received" is only ticked once an organisation has moved the report past *submitted*. Reporters can add more information to the same incident. Offline, the report is saved on the device and labelled **not sent**. An *Emergency contacts* link goes to the emergency information page; no phone numbers are invented. |
| Report Emergency (detailed, 5 steps) | `/app/report/detailed`. See the list after this table. Drafts always open here. |
| My Reports | Search, status and category filters, links to details |
| Report detail | Public timeline only; status rail; evidence; replying to a "needs more information" request (blocked while offline). Internal notes are never visible. |
| Track a report | Look up by reference (`AB-YYYY-NNNNN`). Shows public information only. |
| Drafts and Outbox | Two tabs. Drafts: view, continue, submit or delete. Outbox: retry, remove and last-sync time, with each item's state (pending, syncing, failed). |
| Emergency information, Help | Category guidance and a FAQ |
| Profile, Settings | Editable profile; notification, privacy and account preferences, saved per user |

The five steps of **Report Emergency** are:

1. **Category.** Choose from the active categories, including categories added by the admin.
2. **Details.** Fields specific to the category, plus severity, title and description.
3. **Location.** Device geolocation (real browser API, with real error handling), a map picker, region, district and town lists, and a check that the location is inside Ghana.
4. **Evidence.** Photos are downscaled in the browser; videos are previewable only during the session. Upload progress is simulated. Size and count limits come from the system settings.
5. **Review.** Shows the demo routing result. An acknowledgement must be ticked before submitting.

Further behaviour of the report form:

- Drafts are saved automatically when you leave the form with changes, and can be resumed with `?draft=`.
- A category can be preset with `?category=`.
- When **online**, the result screen shows **Report submitted** and the reference number, and states that *no emergency service has been contacted*.
- When **offline**, the report is saved to the outbox and the result screen says **"Saved to your outbox, not yet sent"**. An offline report is never presented as delivered.

### 1.4 Emergency Personnel (`/personnel`)

| Page | Features |
| --- | --- |
| Overview | Greeting with organisation and branch; a **Critical alert** block for the newest open critical incident with *View incident*, *Respond* (starts review) and *Escalate* (or *Request escalation* for roles without the permission); four plain figures (New, Active, Critical, Resolved in 7 days); *Needs your attention*; Updates & News; recent activity |
| Incidents | Tabs: Incoming, Assigned to me, Active, Resolved, All. Search, category, severity, district and date filters. Scoped to the person's branch and the branches below it. |
| Updates & News | Announcements for the person's organisation, branch, region and nationally. All / Unread / category filters, mark read or unread. |
| Profile & Settings | A read-only *Organisation & position* block (organisation, region, each hierarchy level, branch, role, rank, staff ID) with "ask your administrator" guidance; Profile, Notifications and Security (simulated) tabs; sign out |
| Incident Inbox | New, under review and needs-information incidents routed to the branch (kept under *More tools*, as are Assigned, Teams, Communication, Analytics and Activity) |
| Assigned to me | Open incidents assigned to the signed-in officer |
| Review queue | Needs the `incident.review` permission. Queue with a preview pane; start review; open full review. |
| Active incidents | Every in-progress incident for the organisation |
| Incident workspace | See the list after this table. |
| Map | Incidents and units, with filters. Clearly labelled as simulated positions. |
| Teams and units | Unit list; status changes when the user has `units.manage` |
| Communication | Threads with other personnel and organisations |
| Analytics | Volumes, response times, breakdowns by category, severity and town |
| Activity log, Settings | The organisation's own logs; profile, notification and account settings |

The **incident workspace** supports:

- status transitions: review, verify, request information, dispatch, in progress, resolve, close, reject or mark as duplicate;
- assigning and releasing units;
- public updates;
- internal notes, which are never shown to the public;
- evidence review;
- the full internal timeline;
- a *Routing (simulated)* panel showing each organisation's routed branch path;
- reporter contact details hidden from personnel without the review permission.

The personnel sidebar shows five main sections. Other tools sit in a collapsible *More tools* group. On phones a bottom tab bar holds the five sections. The identity menu at the top of the sidebar switches between demo staff at different branches.

### 1.5 Organisation Administrator (`/org`)

| Page | Features |
| --- | --- |
| Overview | Organisation key figures, pending invitations, unit readiness, recent activity |
| Incidents | Explorer limited to the organisation, with CSV export |
| Units | Add, edit and retire units, change status, map view |
| Reports | Organisation analytics |
| Personnel | Table with filters; details drawer; add or edit with validation; deactivate or reactivate with confirmation. The admin cannot deactivate themselves or change their own role. |
| Account Requests | Pending and rejected requests from `/request-access`, showing branch path, requested role, staff ID and contact. Approve (confirm branch, choose role; administrator access is reserved for the platform), request information, or reject. |
| Branches | Read-only branch tree with active headcount; branch details, the people placed there, and *Invite to branch* |
| Updates & News | Read announcements and publish to the whole organisation or one branch (simulated) |
| Invitations | Pending, accepted, expired and revoked tabs. Send (checks for duplicates), resend, revoke, send again, and *simulate accept*. |
| Roles and permissions | Editable matrix of permissions by organisation role. The Org Admin column is locked. Reset to defaults. Changes take effect immediately for personnel. |
| Activity, Profile, Settings | The organisation's audit log; organisation profile; routing and review settings plus a personal profile |

### 1.6 Emergency Command Centre (`/command`)

| Page | Features |
| --- | --- |
| Overview | Key figures across organisations in scope, critical incidents, organisation load, escalations |
| Live operations | A feed that refreshes every 10 seconds, with pause/resume and a severity filter |
| Map | Filters for category, severity, organisation, status and region |
| Coordination | Tabs by coordination status, with transitions between them |
| Escalation | Grouped by level. Escalating or de-escalating requires a written reason, which is logged. |
| Units | Units across organisations, with the organisation column and a map |
| Communication | Threads between organisations |
| Situation reports | List and viewer; *generate* a report from live data; download it as `.txt` |
| Analytics, Activity | Breakdown by organisation; logs for the command scope |
| Settings | Scope editor: regional, district, one organisation or several. Plus a personal profile. |

The Command Centre has **no** platform-administration rights.

### 1.7 Super Administrator (`/admin`)

| Page | Features |
| --- | --- |
| Overview | Platform health, approvals waiting, organisations, user and incident totals |
| Incidents | Read-only oversight across the platform, with export |
| Analytics | Breakdown by region |
| Users | Search and filters, details drawer, edit, suspend and reactivate |
| Organisations | Tabs by status; add and edit; approve, reject or suspend, each with a reason; personnel list |
| Hierarchy & Branches | Choose an organisation; edit its levels (rename, add or remove the lowest); branch tree; add a child at the next level, edit, move (only to a valid parent one level up), activate or deactivate (cascades to sub-branches); assign the branch administrator; view people per branch. Validation blocks cycles, duplicate sibling names, a second top level and skipped levels. |
| Approvals | All account requests across organisations with branch path and requested role: approve with role and branch, request information or reject. The only place organisation-administrator access can be granted. |
| Updates & News | Publish national or regional announcements (simulated) |
| Agency directory | Grouped by parent body. Every entry is labelled "Proposed participant · not connected", with an affiliation warning. |
| Categories | Add, edit, activate and deactivate. New categories appear in the public report form immediately. |
| Notification management | Broadcasts as drafts, scheduled or sent; send now; edit; delete |
| Integrations | Four statuses: Not connected, Demo mode, Planned, Configured in demonstration. A key/value configuration drawer warns against entering real secrets. |
| System settings | Platform settings (evidence limits, retention, maintenance notice and others) plus *My profile* |
| Security | Session, password and two-step-verification policy form; a permissions matrix built from the role configuration; a notice that real enforcement must happen on the backend |
| Audit log | Every log entry on the platform, with filters |

---

## 2. Simulated features

| Feature | Simulation in the prototype | Real requirement |
| --- | --- | --- |
| Authentication | Choosing a role, or any valid email with a 6+ character password, signs you in | Real accounts, hashed passwords, sessions or tokens, multi-factor authentication for staff |
| Authorisation | `usePermissions().can()`, `RequireRole` and `RequirePermission` in the browser | Server-side checks on every request |
| Routing and dispatch | `services/routing.ts` assigns fictional organisations in the browser | A server routing engine and agreements with real agencies |
| Real-time updates | One shared browser store, so every role sees changes immediately in the same tab | WebSockets or server-sent events |
| Notifications | In-app list only | SMS, email and push providers |
| Evidence upload | Photos are compressed into data URLs, with fake progress; videos are kept only for the session | Object storage, malware scanning, signed URLs |
| Offline sync | The outbox syncs automatically when the app goes back online; failures can be simulated | A service worker, background sync, idempotent submission |
| Invitations | Stored records; "simulate accept" | Email delivery, tokenised links, account creation |
| Account requests | `/request-access` creates a *pending* personnel record; it grants no access until approved | Identity and staff-ID verification, approver rights by hierarchy level, enforced on the server |
| Hierarchy and branch routing | `services/hierarchy.ts` validates the branch tree and routes each incident to the deepest matching active branch, in the browser | A server-side hierarchy service, routing engine and branch-scoped queries |
| Branch visibility | `useScopedIncidents()` filters by the person's branch subtree in the browser | Row-level authorisation on every query |
| Updates & News | Announcements stored locally with per-user read state | A publishing service with audiences, delivery and receipts |
| Voice description | Browser speech recognition, where available | Optional server transcription with consent |
| Integrations | Status labels and settings only | Real connectors, once agreements and credentials exist |
| Unit positions | Fixed simulated coordinates | Live GPS or automatic vehicle location feeds |
| Command live feed | Re-reads the store every 10 seconds | A server event stream |
| Scheduled broadcasts | The status is stored, but nothing is sent when the time arrives | A job scheduler |
| Analytics | Calculated in the browser from mock data | Server aggregation and a data warehouse |

---

## 3. Pages created

**Site**

- `/`
- `/about`
- `/how-it-works`
- `/emergency-information`
- `/contact`
- `/privacy`
- `/terms`
- a 404 page

**Access**

- `/demo`
- `/sign-in`
- `/register`
- `/forgot-password`
- `/request-access`

**Public User (12)**

- `/app`
- `/app/report` (quick report)
- `/app/report/detailed`
- `/app/reports`
- `/app/reports/:id`
- `/app/track`
- `/app/notifications`
- `/app/drafts`
- `/app/emergency-info`
- `/app/help`
- `/app/profile`
- `/app/settings`

**Emergency Personnel (15)**

- `/personnel`
- `/personnel/incidents`
- `/personnel/updates`
- `/personnel/inbox`
- `/personnel/assigned`
- `/personnel/review`
- `/personnel/active`
- `/personnel/map`
- `/personnel/teams`
- `/personnel/comms`
- `/personnel/analytics`
- `/personnel/activity`
- `/personnel/settings`
- `/personnel/notifications`
- `/personnel/incidents/:id`

**Organisation Administrator (15)**

- `/org`
- `/org/incidents`
- `/org/incidents/:id`
- `/org/updates`
- `/org/approvals`
- `/org/branches`
- `/org/units`
- `/org/reports`
- `/org/personnel`
- `/org/invitations`
- `/org/roles`
- `/org/activity`
- `/org/profile`
- `/org/settings`
- `/org/notifications`

**Command Centre (14)**

- `/command`
- `/command/live`
- `/command/updates`
- `/command/map`
- `/command/coordination`
- `/command/escalation`
- `/command/units`
- `/command/comms`
- `/command/sitreps`
- `/command/analytics`
- `/command/activity`
- `/command/settings`
- `/command/notifications`
- `/command/incidents/:id`

**Super Administrator (18)**

- `/admin`
- `/admin/incidents`
- `/admin/incidents/:id`
- `/admin/analytics`
- `/admin/users`
- `/admin/organisations`
- `/admin/hierarchy`
- `/admin/approvals`
- `/admin/updates`
- `/admin/directory`
- `/admin/categories`
- `/admin/notifications`
- `/admin/integrations`
- `/admin/settings`
- `/admin/security`
- `/admin/audit`
- `/admin/inbox`

---

## 4. Data stored in browser storage

Everything is stored under one `localStorage` key, **`alert-bridge-demo`**. It is written by Zustand's `persist` middleware, version 2. Older saved data is replaced with a fresh seed on load.

| Slice | Contents |
| --- | --- |
| `incidents` | Every incident, including the timeline (public and internal events), internal notes, evidence (photos stored as compressed data URLs), assigned organisations, units and personnel, escalation and coordination |
| `organisations` | Fictional organisations: type, level, regions, status, contact details, proposed parent body, hierarchy level names |
| `branches` | The branch tree for each organisation: parent, level, location, contacts, administrator, active flag |
| `announcements` | Updates & News items with audience (national, region, organisation, branch), priority and read-by list |
| `personnel` | Staff in each organisation: org role, branch, staff ID, approval status (including requested role), active flag |
| `units` | Response units: call sign, status, crew, simulated position |
| `users` | Public users, all fictional |
| `notifications` | In-app notifications for every recipient |
| `threads` | Communication threads and their messages |
| `logs` | Activity and audit log |
| `invitations` | Organisation invitations and their lifecycle |
| `categories` | Emergency categories: fields, guidance, organisation types to route to, active flag |
| `integrations` | Integration status and demo configuration |
| `broadcasts` | Platform broadcasts |
| `sitreps` | Situation reports |
| `drafts` | Public user report drafts |
| `outbox` | Reports queued while offline, with their sync status |
| `refCounter` | Next report reference number |
| `orgRolePermissions` | The role and permission matrix for each organisation |
| `orgSettings` | Settings for each organisation |
| `preferences` | Preferences for each user |
| `systemSettings`, `securitySettings` | Platform settings |
| `commandScope` | The Command Centre's scope |
| `superAdmin` | The super admin's profile |
| `seededAt` | When the demo data was generated |
| `session` | The selected role, the demo personnel identity (`actingAs`), simulated offline state, simulated sync failure, last sync time |

Notes on storage:

- Videos are **not** stored. Only a marker is kept: `sessionOnly: true`.
- Toast messages are kept in memory only.
- No passwords and no real personal data are ever stored.

---

## 5. Features requiring backend development

1. **Authentication service.** Registration, verified phone and email, password reset, sessions, multi-factor authentication for staff, account lockout. It must also enforce the session timeout and password policy configured on the Security page.
2. **Authorisation, enforced on the server.**
   - Each role's permissions, and each organisation's role and permission matrix, checked on every API call.
   - Organisation and branch scoping for personnel and org admins: a person sees their branch and everything below it.
   - Approval rights by hierarchy level, so only an administrator above a branch can approve requests for it, and only the platform can grant organisation-administrator access.
   - The configurable scope for the Command Centre.
   - Public users limited to their own reports.
   - Internal notes and internal timeline events removed from every public response.
   - The browser checks in this prototype are for the user experience only, and are **not security**.
3. **Database.** Every entity in section 4, with referential integrity, an audit trail and retention rules.
4. **Incident lifecycle and routing engine.** Validated status transitions, routing rules (organisation and branch), organisations accepting or declining a routed incident, escalation and escalation requests, and coordination between organisations on one shared record.
4a. **Hierarchy service.** Configurable levels per organisation and a branch tree with server-side validation (no cycles, one level at a time, unique sibling names, one top level), moves, deactivation with re-routing, and branch administrators.
4b. **Announcements.** Audience targeting, publishing rights by role and level, read receipts.
5. **Real-time delivery.** Push incident, unit, message and notification changes to connected clients.
6. **Evidence service.** Resumable uploads, type and size validation on the server, malware scanning, stripping location metadata where needed, access-controlled downloads, retention.
7. **Offline-first submission.** A service-worker cache of the app shell, a background sync queue, and idempotency keys so a report is never duplicated.
8. **Notification service.** In-app, SMS, email and push, with user preferences, digests and delivery receipts.
9. **Invitation and approval workflows.** Signed, expiring invitation tokens; an approval queue for personnel and organisations.
10. **Scheduler.** Sends scheduled broadcasts and expires invitations.
11. **Reporting and analytics.** Aggregations on the server, exports, and situation report generation and storage.
12. **Administration.** Category management with versioning, integration credential storage in a secrets manager, and system settings.
13. **Monitoring.** Logging, alerting, backups and disaster recovery for a life-safety system.

---

## 6. Proposed API

The API would be REST, under `/api/v1`, using JSON and bearer tokens. Every endpoint checks the caller's role, permissions and scope.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `POST /auth/password/forgot`, `POST /auth/password/reset`, `POST /auth/mfa/verify`, `GET /me` |
| Reports (public) | `POST /reports` (with an `Idempotency-Key` header), `GET /reports/mine`, `GET /reports/:id` (public view), `GET /reports/track/:ref`, `POST /reports/:id/info-response` |
| Drafts | `GET/POST/PATCH/DELETE /drafts` (optional sync to the server) |
| Evidence | `POST /evidence/uploads` (returns a signed upload URL), `POST /evidence/:id/complete`, `GET /evidence/:id` (signed download) |
| Incidents (staff) | `GET /incidents?status=&category=&severity=&org=&region=`, `GET /incidents/:id`, `POST /incidents/:id/transitions`, `POST /incidents/:id/notes`, `POST /incidents/:id/public-updates`, `POST /incidents/:id/assignments`, `DELETE /incidents/:id/assignments/:unitId`, `POST /incidents/:id/escalations`, `PATCH /incidents/:id/coordination` |
| Units | `GET /units`, `POST /units`, `PATCH /units/:id`, `POST /units/:id/status`, `POST /units/:id/location` |
| Organisations | `GET /organisations`, `POST /organisations`, `PATCH /organisations/:id`, `POST /organisations/:id/decision`, `GET/PATCH /organisations/:id/settings`, `GET/PUT /organisations/:id/role-permissions` |
| Personnel | `GET /organisations/:id/personnel`, `POST`, `PATCH /personnel/:id`, `POST /personnel/:id/deactivate`, `POST /personnel/:id/reactivate`, `POST /personnel/:id/review` |
| Hierarchy | `GET/PUT /organisations/:id/levels`, `GET /organisations/:id/branches`, `POST /branches`, `PATCH /branches/:id`, `POST /branches/:id/move`, `POST /branches/:id/status`, `PUT /branches/:id/admin` |
| Account requests | `POST /access-requests`, `GET /access-requests?org=&branch=&status=`, `POST /access-requests/:id/decision` |
| Announcements | `GET /announcements`, `POST /announcements`, `POST /announcements/:id/read` |
| Report follow-up | `POST /reports/:id/additional-info` |
| Invitations | `GET /organisations/:id/invitations`, `POST`, `POST /invitations/:id/resend`, `POST /invitations/:id/revoke`, `POST /invitations/accept` (token) |
| Communication | `GET /threads`, `POST /threads`, `GET /threads/:id/messages`, `POST /threads/:id/messages` |
| Notifications | `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all`, `GET/PUT /me/preferences` |
| Command | `GET/PUT /command/scope`, `GET /command/live` (SSE), `GET /sitreps`, `POST /sitreps`, `GET /sitreps/:id/export` |
| Analytics | `GET /analytics/summary?scope=&from=&to=&groupBy=` |
| Admin | `GET/PATCH /admin/users`, `POST /admin/users/:id/suspend`, `GET/POST/PATCH /admin/categories`, `GET/POST/PATCH/DELETE /admin/broadcasts`, `POST /admin/broadcasts/:id/send`, `GET/PATCH /admin/integrations`, `GET/PUT /admin/settings/system`, `GET/PUT /admin/settings/security`, `GET /admin/audit` |
| Real-time | `WS /realtime`, with channels for each organisation, incident, user and command scope |

---

## 7. Features requiring external services

| Need | Example service type | Notes |
| --- | --- | --- |
| SMS | A Ghanaian SMS gateway or aggregator | Report confirmations, status updates, verification codes. Needs sender ID registration. |
| Email | A transactional email provider | Invitations, password reset, digests |
| Push notifications | Web Push or Firebase Cloud Messaging | Status changes and broadcasts |
| Maps and geocoding | A licensed tile provider; geocoding; Ghana digital address lookup | The prototype uses the public OpenStreetMap tile server, which is acceptable for light demo use only |
| Media storage | Object storage with a CDN and malware scanning | Evidence photos and videos |
| Organisation dispatch systems | Each partner agency's computer-aided dispatch or incident system | Needs formal agreements first. **None exist.** |
| Unit location | GPS or automatic vehicle location feeds from partner fleets | Live unit positions |
| Weather and hazard data | A meteorological data feed | Flood and storm context for the Command Centre |
| Identity verification | Phone OTP; national ID checks for staff | Approving personnel |
| Monitoring | Error tracking, uptime and log aggregation | Operating the service |

---

## 8. Incomplete work

The frontend scope requested is complete. Items that are intentionally out of scope for this phase:

- Everything in sections 5 to 7. This prototype has **no backend**.
- A service worker or PWA install. Offline behaviour is simulated in the application rather than cached by a service worker.
- Translations. A language preference is stored, but only English text exists.
- Automated unit and end-to-end tests are not part of the repository. Verification was done with typecheck, lint, the production build and scripted headless browser runs during development.

---

## 9. Known limitations

- **Security is not enforced.** All data and permissions live in the browser and can be changed with developer tools.
- **One browser equals one shared world.** Data is not shared between devices or browsers. Opening the demo in two browsers gives two independent datasets.
- **Demo identities are limited.** The Org Admin always belongs to Greater Accra Fire Command (`o-fire-ga`). Personnel can switch between five fictional staff at different branches; other roles have one identity each.
- **Approvals happen at one level.** The demo shows organisation-level and platform-level approval. Branch administrators are recorded but do not have their own sign-in.
- **Positions are simulated.** Units do not move, and incident coordinates are offsets around real towns.
- **Videos are not persisted.** A video can be previewed only during the session in which it was added. Afterwards the evidence item says the preview was only available in the reporter's browser session.
- **Storage size.** Photos are compressed, but `localStorage` is limited to about 5 MB. Many large photos could exceed it; when that happens, saving fails quietly and the data remains in memory for the session.
- **Scheduled broadcasts are not sent automatically** when their time arrives. Use **Send now**.
- **New categories have no custom fields.** Categories created by the admin use the generic detail fields.
- **Bundle size.** The production bundle is one large JavaScript chunk, with no route-level code splitting. That is acceptable for a demo, but routes should be lazily loaded for production.
- **Map tiles need internet.** Without it, the map shows a notice and the rest of the app works.
- **Geolocation** depends on the browser and needs HTTPS or `localhost`.
