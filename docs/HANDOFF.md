# IC-IT Portal: developer hand-off

Read this first. It says what you receive, what is real and what is mocked, and what has to be built to run the portal on staging.

## 1. What you receive

| Item | Where |
|---|---|
| Source code (React 19, TypeScript, Vite) | `source/` in the archive, or the Git repository |
| Production build of the prototype (static files) | `prototype-build/` |
| Screenshots of the screens: desktop, mobile, dark theme, approver view | `screenshots/` |
| Domain model | `src/types.ts` |
| API contract | [API.md](API.md) |
| Design, all v2 screens | Figma **ic-it-portal** (link in `START-HERE.md` of the archive) (pages *v2 · Employee*, *v2 · Admin / HR*) |
| Component library, variables (Light and Dark) | Figma **ic-it portal (work)** (link in `START-HERE.md` of the archive) (pages *Foundations*, *Components*) |
| Live prototype | https://dzhevaha.github.io/ic-it-portal-prototype/ |

When sources disagree: **the live prototype is the reference for behaviour, Figma for appearance.** The pages *Employee* and *Admin / HR* without "v2" in both Figma files are old; ignore them.

## 2. Run it

Node 22.12 or newer.

```bash
npm ci
npm run dev      # http://localhost:5175
npm run build    # type-check + static build in dist/
```

`dist/` is plain static files with relative paths and hash routes (`/#/admin`), so any web server can host the prototype without rewrite rules. **Serve it over HTTP; opening `index.html` as a file does not work.**

Switch users in the prototype: *My space / HR admin* in the sidebar (on mobile: at the top of the *Me* tab) changes between employee and HR. In the HR user menu (on mobile: at the bottom of *Me*), *Demo: sign in as Illya (approver)* changes to the approver.

## 3. What is ready and what is mocked

**Ready to reuse:** all screens and responsive layouts, the component library (`src/components/ui`), design tokens, light and dark theme, form validation, business rules (`src/lib`), the domain model.

**Mocked, must be built:**

| Area | In the prototype | In production |
|---|---|---|
| Data | `src/data/seed.ts` + localStorage | Backend and database |
| Sign-in | None; the URL decides the user | SSO (the design assumes Microsoft 365) |
| Current user | Constants `CURRENT_HR_ID`, `CURRENT_EMPLOYEE_ID` | From the session |
| Approver | Constant `APPROVER_ID` (Illya Tkachuk) | Server setting or permission |
| Permissions | The role filters the menu and closes the routes (`RequireSection` in `App.tsx`); approve buttons are for the approver only. Dashboard, Inbox and search show only what the role may see. All of this is in the browser only | Enforced by the API, see section 5 |
| Date | Fixed: 27.11.2026 (`DEMO_TODAY`) | Server date; fix the time zone rules |
| Files | An uploaded file is kept in the browser tab and can be previewed until reload (`src/lib/files.ts`); demo documents show a sample page | Private file storage; preview and download links |
| Notifications | In the app only; `hr` is one shared inbox | Per user, plus e-mail |
| Social posts, integrations | Static examples | LinkedIn / Facebook / Instagram / Microsoft 365 |
| Public holidays | A few December 2026 dates | Complete calendar per country and year |
| Language | A setting without effect; UI is English | Decide, see section 8 |
| Undo in toasts | Restores a snapshot of the whole state | A reverse API call, or remove it |
| Scheduled posts, document due dates, expiry warnings | Nothing runs on a timer | Background jobs |

Buttons that only show a browser `alert()`: download of demo documents, send login link, reset portal access, sync now, sign out. Find them with `grep -rn "alert(" src`.

Also known: when an employee deletes a document, the text says HR is notified, but no notification is created. The Inbox *Done* tab is built from current records, not from an audit log.

## 4. Path to staging

1. **Backend and database** from `src/types.ts` and [API.md](API.md).
2. **Sign-in.** Replace `src/lib/session.ts` with the real session. Show the *My space / HR admin* switch only to people with a portal role. Remove the *Demo: sign in as…* items (`src/components/layout/AppShell.tsx`, `src/features/shared/pages.tsx`) and *Reset demo data* (Settings).
3. **Connect the store.** All changes go through `createActions` in `src/store/PortalStore.tsx`. Replace each body with an API call. The store is synchronous today, so add **loading, error and retry states**: they are not in the prototype or in Figma.
4. **Hard-coded users.** `src/features/me/*` uses `CURRENT_EMPLOYEE_ID`; replace it with the session user. `grep -rn "CURRENT_\|APPROVER_ID" src` lists every place.
5. **Server-side lists.** Employees, inbox and assets are filtered in the browser. This is fine for about 50 people; add paging if the company grows.
6. **Files:** upload, virus scan, private storage, short-lived download links.
7. **Notifications and e-mail,** then background jobs.
8. **Fonts.** Geologica, IBM Plex Mono and Material Icons load from Google. Host them yourself before launch (GDPR).
9. **Routing.** Hash routes were chosen for GitHub Pages. With your own server, switch to `BrowserRouter`, set `base: '/'` in `vite.config.ts` and add an SPA fallback.
10. **Remove demo data.** `src/data/seed.ts` contains names of real colleagues with invented personal data. Do not import it into staging; use fictional people.

There are no automated tests. Start with the rules in section 6.

## 5. Permissions

**A role = a name + the portal sections it opens.** Roles are created and edited in Settings → Roles & access; see `PortalRole` in `src/types.ts`.

- Sections: Employees (with documents), Vacation, News & posts, IT Assets. A new section of the portal must be added to `Section` and `SECTIONS`.
- An employee has **one role or none**. Without a role only *My space* is open. Assigning another role replaces the current one.
- People are added to or removed from a role in the role itself (Settings) or on the employee's profile, card *Access*. The profile shows only the role name; the role cannot be edited there.
- Starting roles: *Administrator*, *HR* (all sections), *Office manager* (Vacation, News & posts), *News & posts* (news only).
- *Administrator* is built in: all sections and Settings, cannot be deleted. Its name can be changed.
- Only an administrator gives, changes or removes roles. Nobody can change their own role, so the last administrator cannot lock everybody out.
- Deleting a role leaves its employees without a role.
- Role changes are written to the employee's history.

| | No role | Role with the section | Administrator | Approver |
|---|---|---|---|---|
| Own profile, documents, vacation; read news | yes | yes | yes | yes |
| Dashboard, Inbox | – | only items of the open sections | yes | requests to approve |
| Employees / Vacation / News & posts / IT Assets | – | if ticked | yes | by role |
| **Approve vacation and profile changes** | – | **no** | **no** | **only here** |
| Settings and roles | – | – | yes | by role |

*Approver* is one person in iteration 1: Illya Tkachuk. It is a permission of its own; Illya can hold other roles too, and in the prototype also sees the other HR screens and actions. Everyone else sees "Waiting for approval" and no buttons. The API must refuse the decision from anyone else.

## 6. Business rules

**Vacation**
- 30 paid days a year for everybody. No policies and no team-overlap check.
- Working days exclude weekends and public holidays of the employee's country. A half day is 0.5. The backend calculates the value.
- Balance = 30 − approved *Paid vacation* that starts in the selected year (current year by default). **Pending requests do not reduce it.** Sick and unpaid leave are counted separately.
- On the employee page HR can switch the year: cards and requests are shown for that year, from the first working year on. The demo uses 30 days for every year, see open question 3.
- Declining requires a reason, which the employee sees.
- An employee can cancel a pending request, or an approved one that has not started.
- An absence added by HR is approved immediately and the employee is notified.

**Profile changes**
- Fields an employee edits go to the approver, field by field. The record changes only after approval.
- A new pending change replaces the previous pending change of the same field.
- Rejecting requires a comment.
- For HR-managed data (department, manager, office type, employment and others) the employee sends a request with an optional note. `ProfileChange.newValue` is the readable text; `value` is what is written, for example the department id.
- HR edits apply immediately and are written to history.

**Documents**
- Status: `missing` → `review` → `approved` or `rejected`. An upload by HR is approved immediately.
- Rejecting can request a new file with a due date. Deleting a required document makes it `missing` again.
- PDF, JPG or PNG up to 10 MB, checked before upload; the backend must check again.
- The chosen file is previewed before upload. Every stored document has *Preview*; for a document under review HR can approve or reject from it.
- Required items depend on office type and, for some, on country: residence permit (Czechia), insurance card and tax class (Germany).

**Completeness %** = 1 − missing items / (required documents + 8). See `completeness` in `src/lib/selectors.ts`.

**IT assets:** type, model, price, purchase date, assigned to. An asset without an employee shows "Not assigned". The employee sees own assets read-only, without *Assigned to*.

**Messages** are impersonal: they say "Waiting for approval", "approved", "rejected" and never name the approver. History (HR only) records who decided.

**Departments:** a department with active employees cannot be deleted.

**Posts:** Everyone, Internal or External audience. Employees see only published and synced posts for their audience.

## 7. Security and personal data

The portal stores passports, tax ids, IBANs, addresses and sick leave. Before real data is entered:

- Check permissions on the server for every request, including file downloads.
- Return sensitive fields only to roles that need them.
- Encrypt data and files in transit and at rest; define backup and retention (also for archived employees).
- Log who viewed or changed personal data.
- Keep staging behind sign-in, closed to search engines, with fictional data only.
- Keep real data and secrets out of Git. The prototype repository is public.

## 8. Decisions needed from the client

1. Who approves when Illya Tkachuk is away, and who approves Illya's own requests?
2. Confirm the role model (section 5): one role per employee, Settings only for Administrator. Must a section also have a read-only level?
3. Do unused vacation days carry over? How many days does someone get who starts mid-year?
4. A vacation that crosses New Year: which year's balance? (Now: the year it starts.)
5. Does sick leave need approval or a certificate? (Now it follows the same approval as vacation.)
6. Which integrations are needed at launch?
7. Languages at launch: English only, or also German, Czech, Ukrainian?
8. Hosting location and retention periods.
9. The employee dashboard shows colleagues who are out **with the absence type, including sick leave**. This is health data: recommended to show only "Out" to colleagues.

## 9. Acceptance checklist for staging

- [ ] Sign-in works; an employee cannot open `/admin` or another person's data, including by a direct API call.
- [ ] Employee sends a vacation request → the approver sees it → approves → balance and calendar change, employee is notified.
- [ ] Decline without a reason is refused; with a reason, the employee sees it.
- [ ] HR sees "Waiting for approval" and no buttons; a direct API call by HR is refused.
- [ ] Employee requests another department → after approval the profile shows it.
- [ ] Role: create with a name and sections → assign to an employee → only these sections open, also by direct link and API → change → remove.
- [ ] Document: choose a file → preview → upload → HR previews → reject with a due date → upload again → approve.
- [ ] A new employee gets the required documents for office type and country.
- [ ] IT asset: add, assign, edit, delete; visible on the employee's profile.
- [ ] A scheduled post appears at the set time, only for its audience.
- [ ] Light and dark theme, desktop, and phones from 360 px.
- [ ] No demo users, demo menu items or seed data.
