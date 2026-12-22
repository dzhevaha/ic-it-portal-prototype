# API contract

A proposal derived from the prototype. Types are in `src/types.ts`; every action is a method of `createActions` in `src/store/PortalStore.tsx`. Components never change data directly, so the backend is connected in that file.

## Conventions

- JSON over HTTPS. Dates `YYYY-MM-DD`, date-times ISO 8601 with a time zone.
- The user comes from the session, never from the request body. In the prototype some actions receive an author (`byHr`, `by`, `userId`, `authorId`); the server must set these itself.
- Errors: `400` invalid input, `401` not signed in, `403` not allowed, `404` not found, `409` already decided or changed by someone else.
- The change, its history entry and its notifications belong in one transaction.

**Access in the tables below:** "HR", "office manager" mean a role that opens the matching section (Employees, Vacation, News & posts, IT Assets), "admin" means the built-in Administrator role. See HANDOFF section 5.

## Reading

| Endpoint | Returns | Access |
|---|---|---|
| `GET /me` | Current employee, role with sections, `canApprove` | everyone |
| `GET /employees?status=&office=&department=&q=` | `Employee[]` | HR, admin, approver (read) |
| `GET /employees/:id` | `Employee` | HR, admin, approver, own record |
| `GET /employees/:id/documents` | `EmployeeDocument[]` | HR, admin, own |
| `GET /employees/:id/history` | `HistoryEvent[]` | HR, admin |
| `GET /documents/:id/file` | The file or a short-lived link | HR, admin, own |
| `GET /leave-requests?status=&employeeId=&from=&to=` | `LeaveRequest[]` | team: office manager, HR, admin, approver; otherwise own |
| `GET /profile-changes?status=` | `ProfileChange[]` | HR, admin, approver; otherwise own |
| `GET /posts?status=` | `Post[]` | employees: published, own audience |
| `GET /assets?type=&assignedTo=` | `Asset[]` | HR, admin; otherwise own |
| `GET /notifications` | `Notification[]` | own |
| `GET /holidays?country=&year=` | `{ date, name }[]` | everyone |
| `GET /roles` | `PortalRole[]` | Administrator; names only: section Employees |
| `GET /departments` | `Department[]` | everyone |
| `GET /settings/document-rules`, `/settings/integrations` | Rules per office type, `Integration[]` | rules: HR, admin; integrations: admin |

Employees also see colleagues who are out and birthdays on their dashboard. Return only name, date and position there, not whole `Employee` records and not the absence type (the prototype still shows the type; see HANDOFF section 8, question 9).

## Changing

| Action in the store | Endpoint | Rules |
|---|---|---|
| `createLeave(data, byHr)` | `POST /leave-requests` | Server calculates `days`. Created by HR for someone → `approved` |
| `decideLeave(id, decision, comment)` | `POST /leave-requests/:id/decision` | **Approver only.** Comment required for `declined` |
| `cancelLeave(id)` | `POST /leave-requests/:id/cancel` | Owner; pending, or approved and not started |
| `deleteLeave(id)` | `DELETE /leave-requests/:id` | HR, admin |
| `updateEmployee(id, patch)` | `PATCH /employees/:id` | HR, admin. Applied at once, written to history |
| `submitProfileChanges(employeeId, changes)` | `POST /employees/:id/profile-changes` | Owner. Replaces own pending change of the same field. Allow only known fields |
| `decideProfileChanges(ids, decision, comment)` | `POST /profile-changes/decision` | **Approver only.** Approve writes `value ?? newValue`; reject requires a comment |
| `uploadDocument(data, by)` | `POST /employees/:id/documents` (multipart) | Owner → `review`; HR → `approved`. PDF, JPG, PNG, max. 10 MB |
| `decideDocument(id, decision, opts)` | `POST /documents/:id/decision` | HR, admin. `{ comment, requestNew, dueDate }` |
| `requestDocument(id, opts)` | `POST /documents/:id/request` | HR, admin. `{ dueDate, message }`; notification and e-mail |
| `deleteDocument(id)` | `DELETE /documents/:id` | HR, or owner for own uploads. A required document becomes `missing` |
| `sendReminder(ids, message)` | `POST /reminders` | HR, admin |
| `addEmployee(data)` | `POST /employees` | HR, admin. Creates the required document list from the rules and sends an invitation |
| `archiveEmployee(id, opts)` / `restoreEmployee(id)` | `POST /employees/:id/archive` / `/restore` | HR, admin. `{ date, reason }`; archiving must also remove access |
| `saveAsset(asset)` | `POST /assets`, `PUT /assets/:id` | HR, admin |
| `deleteAsset(id)` | `DELETE /assets/:id` | HR, admin |
| `savePost(post)` | `POST /posts`, `PUT /posts/:id` | Office manager, HR, admin. `Published`, `Scheduled` or `Draft` |
| `deletePost(id)` / `togglePin(id)` | `DELETE /posts/:id` / `PATCH /posts/:id` | Office manager, HR, admin |
| `toggleLike(id)` | `PUT` / `DELETE /posts/:id/like` | Everyone |
| `addComment(id, text)` | `POST /posts/:id/comments` | Everyone |
| `markRead(id)` / `markAllRead()` | `POST /notifications/:id/read`, `/notifications/read-all` | Own |
| `setRule(office, item, patch)` | `PATCH /settings/document-rules` | Admin |
| `saveDepartment(d)` / `deleteDepartment(id)` | `POST`, `PUT`, `DELETE /departments/:id` | Admin. `409` if it has active employees |
| `saveRole(role, memberIds)` | `POST /roles`, `PUT /roles/:id` | Administrator. Unique name, at least one section. `memberIds` = complete list of employees with the role; it replaces their previous role. Sections of the built-in role are fixed |
| `deleteRole(id)` | `DELETE /roles/:id` | Administrator. Not the built-in role; its employees are left without a role |
| `updateEmployee(id, { roleId })` | `PUT /employees/:id/role` | Administrator. `null` removes the role. `403` for the own role |
| `setIntegration(id, connected)` | `/settings/integrations/:id` | Admin |

Not in the store yet, but there are buttons for them: sign out, send login link, reset portal access, sync now, download of demo documents. Personal settings (language, notifications, privacy) are kept in the browser and need `GET` / `PATCH /me/settings`.

`resetDemo` exists only for the prototype; remove it.

## Model notes

- `Asset.price` is free text ("1 249 €"). For reports, store an amount and a currency.
- `Notification.to = 'hr'` is one shared inbox. Create one notification per recipient instead: a request that needs approval goes to the approver, a document goes to HR.
- `ProfileChange` has no `decidedBy` / `decidedAt`; add them on the server.
- `HistoryEvent.by` is a name; store a user id.
