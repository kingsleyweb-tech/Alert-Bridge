# Alert Bridge — frontend prototype

> **Demonstration only.** Alert Bridge is a university project prototype. It is **not** an emergency service, it does not contact any emergency organisation, and it is not affiliated with, integrated with or endorsed by any Ghanaian agency. All people, organisations, phone numbers, incidents and locations in the app are fictional. In a real emergency, contact your local emergency services directly.

## 1. Project overview

Alert Bridge is an emergency reporting and coordination system designed for Ghana. A member of the public reports an emergency in five short steps. The report is routed to the right responding organisations, and responders, organisation administrators, an emergency command centre and platform administrators all work from the same shared picture.

This repository contains the **complete frontend prototype**. There is no backend. Every screen works, and data is held in the browser:

- a central in-memory store;
- generated mock data;
- `localStorage`.

The prototype has five separate role interfaces, each with its own navigation, dashboard, pages and permissions:

| Role | What it is for |
| --- | --- |
| Public User | Report emergencies, follow your reports, drafts and offline outbox, safety guidance |
| Emergency Personnel | Incident inbox, review and verification, assignments, map, teams, communication |
| Organisation Administrator | Run one organisation: personnel, invitations, roles and permissions, units, reports |
| Emergency Command Centre | Multi-agency operational picture, coordination, escalation, situation reports |
| Super Administrator | Platform-wide users, organisations, approvals, categories, integrations, security, audit |

## 2. Technologies used

| Area | Technology |
| --- | --- |
| UI framework | React 19, TypeScript 5.9 (strict mode) |
| Build tool | Vite 8 |
| Styling | Tailwind CSS v4, with design tokens defined in `src/index.css` using `@theme` |
| Routing | React Router 7 |
| State and persistence | Zustand 5 with the `persist` and `immer` middleware |
| Maps | Leaflet with React Leaflet, using standard OpenStreetMap tiles (shown muted) |
| Charts | Recharts. Every chart also has a table view. |
| Icons | Lucide icons |
| Font | Inter, self-hosted through `@fontsource-variable/inter` |
| Linting | ESLint 10 with typescript-eslint, react-hooks and react-refresh |

## 3. Installation

Requirements: **Node.js 20 or newer** (developed on Node 24) and npm.

```bash
git clone <repository-url> alert-bridge
cd alert-bridge
npm install
```

## 4. Running the application

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server at **http://localhost:5190** |
| `npm run build` | Type-checks, then builds the production bundle into `dist/` |
| `npm run preview` | Serves the production build at **http://localhost:5191** |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Runs the TypeScript project build (`tsc -b`) |

To present a demonstration:

1. Run `npm run dev`.
2. Open the site and choose **Explore the demo**, or go to `/demo`.
3. Pick a role.

Internet access is only needed for the map tiles. Without it, the maps show an "offline" notice and everything else keeps working.

## 5. Demonstration roles

The role selection screen at `/demo` lists all five roles. For each one it shows what the role does, its data scope and the fictional person you sign in as. You can switch role at any time without losing data, using either:

- the role switcher at the top of the sidebar; or
- the floating **Demo** button in the bottom-right corner.

| Role | Signed in as (fictional) | Home | Data scope |
| --- | --- | --- | --- |
| Public User | Ama Mensah | `/app` | Only her own reports |
| Emergency Personnel | Kofi Boateng, Station Officer (Senior Personnel), Greater Accra Regional Fire Headquarters. Switch to other demo staff from the identity menu in the sidebar. | `/personnel` | Incidents routed to their branch and every branch below it |
| Organisation Administrator | Abena Asante | `/org` | Greater Accra Fire Command only |
| Emergency Command Centre | Yaw Darko | `/command` | Configurable: regions, districts, one organisation or several. The default is Greater Accra and Central. No platform-admin rights. |
| Super Administrator | Efua Sarpong | `/admin` | Entire platform. Incidents are read-only (oversight). |

### Organisational hierarchy, visibility and routing

Each organisation has its own configurable levels. For example:

- Police: Regional Command › Division › District › Station
- Fire: Regional Command › District Command › Station
- Ambulance: Regional Zone › District › Station / Unit

Branches form a tree inside each organisation (`src/services/hierarchy.ts`, seeded by `src/data/hierarchy.ts`).

- **Routing.** A new report goes to every organisation its category needs. Inside each one it is routed to the deepest active branch that matches the town, then the district, then the region, falling back to the top level. All organisations share one incident record. Each sees it at its own routed branch. The routing is shown on the incident ("Routing (simulated)") and on the public result screen.
- **Visibility.** Personnel see incidents routed to their branch or any branch below it, plus anything they are assigned to. Top-level staff see the whole organisation. National headquarters staff see their service type nationwide.
- **Demo identities.** As Emergency Personnel, use the identity menu at the top of the sidebar to switch between Kofi (regional), Esi (Tema Fire Station), Kwesi (Madina District Police), Ayamga (Bolgatanga Ambulance Station) and Ebenezer (Police National Headquarters). The dashboard and lists change with the branch.
- **Accounts.** `/request-access` lets staff choose an organisation, drill down the hierarchy to their branch and enter their details (name, staff ID, official email, phone, rank, requested role). The request is created as **pending** and grants no access. Org administrators review it under **Account Requests**: approve with a confirmed branch and role, request information or reject. Only the platform administrator can grant organisation-administrator access.
- **Management.** The Super Administrator's **Hierarchy & Branches** page edits levels, adds, edits, moves, activates and deactivates branches and assigns branch administrators. Validation in the browser blocks loops, duplicate sibling names, a second top level and skipped levels. Org administrators see a read-only **Branches** tree with the people in each branch and can invite people into a branch.

> All of this is enforced in the browser only. A real system must enforce branch scope, approval rights and routing on the server for every request.

The public sign-in page at `/sign-in` accepts any valid email with a password of 6 or more characters, and signs you in as the public user. No real authentication takes place.

### A suggested walkthrough for a presentation

1. As the **Public User**, open **Report Emergency**. Tap a type, let the browser find your location (or choose it manually) and press **SEND EMERGENCY REPORT**. The result screen shows the reference (`AB-YYYY-NNNNN`), the simulated routing and a progress ladder: saved on this device › submitted › received by an organisation. "Received" only ticks once an organisation has opened the report. You can add more information to the same report from there. The five-step form is still available at `/app/report/detailed`.
2. Switch to **Emergency Personnel**. A critical report appears in the **Critical alert** block on the Overview, and every new report is under **Incidents › Incoming**.
3. Open it, then:
   - choose **Start review**, then **Verify**;
   - assign a unit;
   - post a status update.
4. Switch back to the **Public User** and open the report. The public timeline shows the update. Internal notes are never shown to the public.
5. As the **Organisation Administrator**, open **Roles & Permissions** and remove "Review and verify incidents" from Senior Personnel. As Emergency Personnel, the review actions now disappear.
6. As the **Command Centre**:
   - escalate the incident;
   - coordinate it with another organisation;
   - generate a situation report.
7. Open the **Demo** button and turn on **Simulate offline**. Submit a report as the public user. It is saved on the device and clearly marked *not sent*. Turn offline off and it syncs automatically.
8. Open `/request-access`, request a place at a fire station, then sign in as the **Organisation Administrator** and approve it under **Account Requests**.
9. As the **Super Administrator**, open **Hierarchy & Branches**, add a station under a district and try to move a branch under its own child: the move is refused.

## 6. Page structure

```
src/
├── App.tsx                  Route table for every page and role
├── main.tsx                 Entry point (router, font, global CSS)
├── index.css                Design tokens (colours, type, motion) and base styles
├── types/                   Domain types shared by every role
├── config/                  roles.ts (central permission config), navigation.ts, categories.ts
├── data/                    seed.ts (mock data generator), hierarchy.ts (seeded branch trees), ghana.ts (regions, districts, towns), credits.ts
├── store/                   useStore.ts (central store and all actions), toast.ts
├── services/                routing.ts (which organisations receive a report), hierarchy.ts (branch tree, validation, branch routing)
├── hooks/                   useScope.ts (role-scoped data, permission checks)
├── lib/                     utils.ts (formatting, labels, CSV, downloads)
├── components/
│   ├── ui/                  Buttons, fields, badges, modals and drawers, tables, tabs, notices
│   ├── layout/              PublicLayout, AppShell (role sidebar), RequireRole, DemoControls, Logo
│   ├── incidents/           IncidentExplorer, IncidentWorkspace, timeline, evidence, status rail
│   ├── map/                 IncidentMap, MapPicker
│   ├── charts/              Chart building blocks with table views
│   └── views/               Reusable role views: analytics, activity logs, comms, units, notifications, profile, map explorer
└── pages/
    ├── site/                Public website
    ├── auth/                Sign in, register, forgot password, RequestAccess.tsx (staff account requests)
    ├── RoleSelect.tsx       Demo role selection
    ├── public/              Public user application (QuickReport.tsx, detailed ReportWizard.tsx)
    ├── personnel/           Emergency personnel interface
    ├── org/                 Organisation administrator interface
    ├── command/             Emergency command centre interface
    ├── admin/               Super administrator interface
    ├── hierarchy/           Account requests, branch trees, hierarchy management, Updates & News pages
    └── shared.tsx           Pages shared by several roles (notifications)
public/images/               Licensed photographs and credits.json
```

### Routes

| Area | Routes |
| --- | --- |
| Public website | `/`, `/about`, `/how-it-works`, `/emergency-information`, `/contact`, `/privacy`, `/terms` |
| Access | `/demo`, `/sign-in`, `/register`, `/forgot-password`, `/request-access` |
| Public User | `/app`, `/app/report` (quick report), `/app/report/detailed`, `/app/reports`, `/app/reports/:id`, `/app/track`, `/app/notifications`, `/app/drafts`, `/app/emergency-info`, `/app/help`, `/app/profile`, `/app/settings` |
| Emergency Personnel | `/personnel` plus `incidents`, `updates`, `map`, `settings` (the five main sections), and `inbox`, `assigned`, `review`, `active`, `map`, `teams`, `comms`, `analytics`, `activity`, `settings`, `notifications`, `incidents/:id` |
| Organisation Administrator | `/org` plus `incidents`, `incidents/:id`, `updates`, `approvals`, `branches`, `units`, `reports`, `personnel`, `invitations`, `roles`, `activity`, `profile`, `settings`, `notifications` |
| Command Centre | `/command` plus `live`, `map`, `updates`, `coordination`, `escalation`, `units`, `comms`, `sitreps`, `analytics`, `activity`, `settings`, `notifications`, `incidents/:id` |
| Super Administrator | `/admin` plus `incidents`, `incidents/:id`, `analytics`, `users`, `organisations`, `hierarchy`, `approvals`, `updates`, `directory`, `categories`, `notifications` (management), `integrations`, `settings`, `security`, `audit`, `inbox` (own notifications) |

Every role route is wrapped in `RequireRole`:

- With no role selected, it redirects to `/demo?next=…`.
- With a different role selected, it shows an "Access restricted" page with a switch-role option.

Inside the pages, actions are checked with `usePermissions().can(...)` or wrapped in `RequirePermission`.

## 7. Mock data implementation

`src/data/seed.ts` generates the demonstration data. It uses a seeded random generator, so every reset produces the same data, with timestamps relative to the moment of reset. The data includes:

- **About 20 fictional organisations.** Regional and national fire, police and ambulance commands, plus disaster response, armed forces support, an immigration liaison desk, volunteer groups and a coordination centre. Some organisation requests are pending.
- **Branch trees for each organisation:** regional headquarters, divisions, districts and stations in Accra, Tema, Madina, Kasoa, Kumasi, Tamale, Bolgatanga, Cape Coast, Ho, Sunyani and other towns.
- **Personnel for each organisation**, each placed in a branch. Org roles include Org Admin, Incident Manager, Senior, Personnel and Read-only. Some account requests are pending.
- **Announcements** for Updates & News at national, regional, organisation and branch level.
- **Response units** with call signs, crews, base towns and simulated positions.
- **Public users** with Ghanaian names and `+233 … 555 …` style fictional numbers.
- **Incidents** across all categories and statuses. Locations are in real towns: Accra, Tema, Madina, Kasoa, Kumasi, Tamale, Bolgatanga, Cape Coast, Ho, Sunyani and more, at named landmarks. Each incident has:
  - public and internal timeline events;
  - internal notes;
  - evidence;
  - unit assignments;
  - an escalation level;
  - a coordination state.
- **Supporting records:** notifications, communication threads, activity and audit logs, invitations, situation reports, broadcasts, integrations, and system and security settings.

`src/data/ghana.ts` holds the regions, districts and towns, with coordinates and landmarks.

`src/services/routing.ts` decides which organisations receive a new report. Each category lists the organisation types it needs. For each type, routing prefers an approved regional organisation covering the report's region and otherwise falls back to a national one.

## 8. Local data persistence

All application data lives in one Zustand store (`src/store/useStore.ts`) and is saved to `localStorage` under the key **`alert-bridge-demo`**.

- Every role reads and writes the same records. That is why a public report appears immediately in the personnel inbox.
- Writes to storage never throw: private browsing or full storage are handled quietly.
- Outbox items caught mid-sync when the page closes are reset to *pending* on reload.
- Photos attached to reports are stored as small compressed JPEG previews.
- Videos are never stored. They can be previewed only during the session in which they were added.

## 9. Resetting the demonstration data

There are three ways to reset:

- Click the floating **Demo** button (bottom-right, in every role interface), then **Reset demo data**, and confirm. All data, drafts and outbox items return to the original seed, and you are signed out of the demo role.
- Or clear the site's storage in the browser.
- Or run `localStorage.removeItem('alert-bridge-demo')` in the console, then reload.

## 10. Features currently simulated

| Feature | How it is simulated |
| --- | --- |
| Sign-in, registration, password reset | Form validation only. No accounts, passwords or emails exist. |
| Emergency dispatch | Reports are routed to fictional organisations inside the browser. **No real service is contacted.** |
| Notifications | In-app only. Email, SMS and push are shown as "not connected". |
| Evidence upload | Files are processed in the browser with a simulated progress bar. Nothing is uploaded. |
| Offline mode | The **Demo** controls or the header pill toggle a simulated offline state. The browser's real `online` and `offline` events are also detected. Reports submitted offline go to an outbox. They are never shown as delivered, and they sync when the connection returns. A "simulate sync failure" switch demonstrates the failed state and retry. |
| Messaging | Threads and messages are stored locally. Nothing is sent anywhere. |
| Invitations and approvals | Recorded in the store. "Simulate accept" demonstrates the full lifecycle. |
| Integrations | Statuses (Not connected, Demo mode, Planned, Configured in demonstration) and settings are stored locally. No connections are made. |
| Unit and incident positions | Simulated coordinates around real towns. |
| Analytics and situation reports | Calculated live from the mock data. Exports are CSV or text files generated in the browser. |
| Permissions | Checked in the browser from `src/config/roles.ts` and the organisation role matrix. |
| Hierarchy, branch visibility and routing | Calculated in the browser from the branch tree. |
| Account requests and approvals | Stored locally. No identity or staff-ID check is made. |
| Updates & News | Announcements are published into the local store. Nothing is sent by SMS, email or push. |
| Voice description | Uses the browser's speech recognition where available. Nothing is recorded or uploaded. |

Device geolocation in the report form is **real**. The browser asks for permission. If it is refused, the app says so and never invents a location.

## 11. Features that require backend development

> **Important: permissions are only enforced in the browser in this prototype.** A real deployment must enforce authentication, role permissions, organisation scope and the hiding of internal notes from the public **on the server, for every request**. Anyone can edit browser storage.

The backend phase needs at least:

- **Authentication and accounts:** real sign-in, registration, password reset, phone verification, two-step sign-in for staff, and sessions.
- **Authorisation:** server-side role and permission checks, organisation, branch and command scopes, approval rights by hierarchy level, and an audit trail.
- **Hierarchy service:** server-side branch tree with the same validation rules (no loops, one level at a time, unique names), and routing computed on the server.
- **Staff verification** for account requests (staff ID and official email checks).
- **A database** for incidents, organisations, personnel, units, users, notifications, threads, logs and settings.
- **Secure evidence storage:** media upload, virus scanning, retention and access control.
- **Incident routing and real-time updates:** server-side routing, and live updates over WebSockets or server-sent events instead of the shared browser store.
- **Notifications:** SMS, email and push providers.
- **Offline sync:** a background or service-worker sync queue with idempotent submission.
- **Maps:** a licensed tile provider and geocoding, such as Ghana digital addresses.
- **Partner agreements** with any real emergency organisation before any integration.

Full detail, including proposed API endpoints, is in [FRONTEND_FEATURES_AND_BACKEND_REQUIREMENTS.md](FRONTEND_FEATURES_AND_BACKEND_REQUIREMENTS.md).

## Photo credits

Photographs in `public/images` are used under their stated licences. Credits are listed on the About page (`/about#credits`) and in `public/images/credits.json`. If an image fails to load, a neutral fallback is shown.
