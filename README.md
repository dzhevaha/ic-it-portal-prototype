# IC-IT Portal: front-end prototype (iteration 1)

This is the working front end of the internal HR portal, built from the Figma file **ic-it portal (work)** (pages *v2 · Employee*, *v2 · Admin / HR*, *Components*, *Foundations*). The app has no backend. All data is mock data in the browser, so the flows can be tested end to end and the code can go straight to implementation.

- **Live:** https://dzhevaha.github.io/ic-it-portal-prototype/
- **Stack:** React 19, TypeScript, Vite, react-router (HashRouter). No UI library: everything comes from the project's own design system.
- **Demo users:**
  - `/admin/*` is HR admin **Nataliia Ukho**.
  - `/me/*` is employee **Volodymyr Dzhevaha**.
  - Switch between them with the "My space / HR admin" control in the sidebar.
- **Demo date:** 27.11.2026 (`DEMO_TODAY` in `src/data/seed.ts`).
- **Reset:** your changes are saved in localStorage. To start over, use Settings → *Reset demo data*.

```bash
npm install
npm run dev      # http://localhost:5175
npm run build    # type-check + production build to dist/
npm run deploy   # build and publish dist/ to the gh-pages branch (GitHub Pages)
```

## Structure

```
src/
  types.ts                 domain model (what the API should return)
  data/seed.ts             mock data: employees, documents, requests, posts, rules, holidays
  store/PortalStore.tsx    state + ALL mutations as named actions (= future API calls)
  lib/
    selectors.ts           business rules: missing fields/docs, completeness %, vacation balance
    date.ts                dates, working days with public holidays, relative time
    session.ts             current user/mode, mobile breakpoint, nav counters
  styles/
    tokens.css             design tokens 1:1 with Figma variables (colors, spacing, radius, type)
    base.css               reset + layout helpers
    components.css         component styles (buttons, badges, fields, cards, dialogs…)
    layout.css             app shell: sidebar, topbar, mobile header, tab bar
    features.css           screen-specific: vacation timeline, photo grid
  components/
    ui/                    design-system components (Figma page "Components")
      basics.tsx           Icon, Button, IconButton, Badge, Count, Avatar (with completeness ring), Card, Alert, Photo, Empty
      forms.tsx            TextField, SelectField, TextArea, Checkbox, Radio, Toggle, SearchInput
      navigation.tsx       Tabs, Segment, Popover, Menu, MoreMenu, FilterChip
      overlays.tsx         Dialog (bottom sheet on mobile), Drawer, Toasts
    layout/AppShell.tsx    sidebar, topbar (global search, quick add, notifications), mobile header + tab bar
  features/
    shared/                dialogs and composite rows used by both roles
    admin/                 HR screens
    me/                    employee screens
```

## Screens and routes

| Route | Screen |
|---|---|
| `/admin` | Dashboard: stats, Needs attention, feed, who's out, birthdays |
| `/admin/inbox?f=approvals\|missing\|expiring\|done` | Inbox: everything that needs HR action |
| `/admin/employees?office=External&incomplete=1&upload=1` | Employees: All / Internal / External, search, department and employment filters, incomplete-only toggle |
| `/admin/employees/new` | Add employee (2 steps) |
| `/admin/employees/archive` | Archive and restore |
| `/admin/employees/:id/(documents\|vacation\|history)` | Employee: Profile (Save, change requests), Documents, Vacation, History |
| `/admin/vacation`, `/requests`, `/balances` | Team calendar (month timeline, holidays), requests, balances |
| `/admin/news?new=1\|edit=:id` | News & posts with the editor drawer |
| `/admin/assets` | IT Assets: company equipment (device type, model, price, purchase date, assigned to); also a tab on the employee page and a card on My profile (without *Assigned to*) |
| `/admin/settings/(departments\|vacation\|roles\|integrations)` | Document rules, departments, policies, roles, integrations |
| `/me` | Employee dashboard |
| `/me/news`, `/me/news/:id` | News, post with comments and photo viewer |
| `/me/vacation?r=:id` | My vacation, request details, declined reason |
| `/me/profile?hr=1` | My profile: editable fields go to Illya Tkachuk for approval; request a change to HR data |
| `/me/documents?upload=1` | My documents: upload, re-upload after rejection, delete |
| `/me/settings`, `/…/notifications`, `/…/search` | Settings, notifications, mobile search |

On screens narrower than 768px the sidebar is replaced by a mobile header and a bottom tab bar, dialogs open as bottom sheets, and tables become lists.

## Key flows (all work in the prototype)

1. **An employee changes their profile.** My profile → edit fields → *Send for approval*. The changes are stored as `ProfileChange` with status `pending`. In iteration 1 the only approver is Illya Tkachuk (`APPROVER_ID` in `seed.ts`), with no HR step in between. Approve/Reject buttons are shown only to him; HR sees *Waiting for Illya Tkachuk*. In the prototype the admin user menu has *Demo: sign in as Illya (approver)* / *as Nataliia (HR)*. The approver sees a card on the employee's Profile and in the Inbox and can approve or reject each field or all at once. A rejection requires a comment, which the employee sees as a card on My profile and in notifications.
2. **Documents.** The employee uploads a file and it goes to `review`. HR either approves it, or rejects it with a reason, a comment and an optional *request new upload* with a due date. The employee sees the comment and an *Upload again* button. HR can request a missing document with a due date and message, upload on the employee's behalf (approved immediately), replace a file, or delete one. Employees can delete files they uploaded themselves.
3. **Vacation.** The employee sends a request with an optional note; working days are counted with the employee's country holidays. Illya Tkachuk approves, or declines with a required reason. Iteration 1 has one rule for everybody (30 days a year, no vacation policies in Settings) and no team-overlap checks. The employee's note is shown under the dates, separately from status messages. The employee sees the reason and can request other dates or cancel. HR can add an absence directly; it is approved immediately.
4. **Missing data.** Required items depend on the office type (Settings → Document rules) and the employee's country. Completeness % appears in the avatar ring. HR sends a reminder from the employee profile.

## API contract

Components never change data directly. Every mutation is one method in `src/store/PortalStore.tsx` (`createActions`). To connect the backend, implement these methods as API calls; the rest of the UI stays the same. Suggested endpoints:

| Action | Endpoint | Notes |
|---|---|---|
| `createLeave(data, byHr)` | `POST /leave-requests` | backend calculates `days`; HR-created = approved |
| `decideLeave(id, decision, comment)` | `POST /leave-requests/:id/decision` | comment required for `declined` |
| `cancelLeave(id)` / `deleteLeave(id)` | `POST /leave-requests/:id/cancel` / `DELETE /leave-requests/:id` | |
| `updateEmployee(id, patch)` | `PATCH /employees/:id` | HR only, applied immediately, written to history |
| `submitProfileChanges(employeeId, changes)` | `POST /employees/:id/profile-changes` | employee; replaces own pending change of the same field |
| `decideProfileChanges(ids, decision, comment)` | `POST /profile-changes/decision` | approve applies values; reject requires comment |
| `uploadDocument(data, by)` | `POST /employees/:id/documents` (multipart) | employee → `review`, HR → `approved` |
| `decideDocument(id, decision, opts)` | `POST /documents/:id/decision` | `{ comment, requestNew, dueDate }` |
| `requestDocument(id, opts)` | `POST /documents/:id/request` | `{ dueDate, message }` → e-mail + notification |
| `deleteDocument(id)` | `DELETE /documents/:id` | required doc becomes `missing` again |
| `sendReminder(ids, message)` | `POST /reminders` | |
| `archiveEmployee` / `restoreEmployee` / `addEmployee` | `POST /employees/:id/archive` / `…/restore` / `POST /employees` | new employee gets the required checklist from rules |
| `savePost` / `deletePost` / `togglePin` | `PUT /posts/:id`, `POST /posts`, `DELETE /posts/:id` | `status`: Published / Scheduled / Draft |
| `toggleLike` / `addComment` | `POST /posts/:id/like`, `POST /posts/:id/comments` | |
| `markRead` / `markAllRead` | `POST /notifications/:id/read`, `POST /notifications/read-all` | |
| `setRule`, `saveDepartment`, `deleteDepartment`, `setRoles`, `savePolicy`, `setIntegration` | `/settings/*` | admin only |

Notifications and history entries are created inside the actions. On the backend they belong in the same transaction as the change.

Business rules that must also live on the backend are in `src/lib/selectors.ts` (`missingFields`, `missingDocs`, `completeness`, `balance`) and `src/lib/date.ts` (`workingDays`).

## Design system

- Tokens in `src/styles/tokens.css` use the Figma variable names (`--color-bg-brand`, `--space-16`, …). Text styles are classes: `.t-display`, `.t-h1…h3`, `.t-body`, `.t-small`, `.t-caption`, `.t-label` (mono uppercase), `.t-number`.
- Fonts are Geologica and IBM Plex Mono (Google Fonts). Icons are Material Icons (filled) via the icon font. The absence icons are: vacation `flight`, sick leave `medical_services`, unpaid `event_busy`.
- Dark theme: `:root[data-theme='dark']` in `tokens.css` overrides the same color tokens, so components need no changes; use tokens, not hex values. Desktop: sun/moon toggle in the header. Mobile: Light / Dark / System in personal Settings (employee: Me → Settings; HR: Me → Theme & notifications) (`src/lib/theme.ts`, stored in localStorage `icit-theme`; an inline script in `index.html` applies it before first paint). The Figma file has light only.
- Every component in `components/ui` corresponds to a component on the Figma page *Components* and has the same states (field: default / focus / missing / error / disabled; badge tones; button variants).

## Not in this iteration

Org chart, polls, export, office locations (only the office *type*), translations (language setting only), real file storage, SSO. Social posts are mocked; "Open on LinkedIn" opens linkedin.com.
