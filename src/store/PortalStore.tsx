/**
 * Client-side store for the prototype.
 *
 * Every mutation is a named action (approveLeave, rejectDocument, …). In production each action becomes one API call
 * (see docs/API.md); components never change state directly, so swapping the implementation is local to this file.
 * State is persisted to localStorage so the demo survives reloads; "Reset demo data" in Settings restores the seed.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as seed from '../data/seed'
import type {
  Asset, Department, Employee, EmployeeDocument, HistoryEvent, Integration, LeaveRequest, LeaveType, Notification,
  OfficeType, Post, PortalRole, ProfileChange, Section, Toast,
} from '../types'
import { fullName } from '../lib/selectors'
import { dmy, nowISO, range, workingDays } from '../lib/date'

export interface PortalState {
  employees: Employee[]
  documents: EmployeeDocument[]
  leaveRequests: LeaveRequest[]
  profileChanges: ProfileChange[]
  posts: Post[]
  notifications: Notification[]
  history: HistoryEvent[]
  departments: Department[]
  documentRules: typeof seed.documentRules
  integrations: Integration[]
  assets: Asset[]
  roles: PortalRole[]
}

const STORAGE_KEY = 'icit-portal-demo-v8'
const initialState = (): PortalState => structuredClone({
  employees: seed.employees, documents: seed.documents, leaveRequests: seed.leaveRequests, profileChanges: seed.profileChanges,
  posts: seed.posts, notifications: seed.notifications, history: seed.history, departments: seed.departments,
  documentRules: seed.documentRules, integrations: seed.integrations, assets: seed.assets, roles: seed.roles,
})
const load = (): PortalState => {
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return { ...initialState(), ...JSON.parse(raw) } } catch { /* ignore */ }
  return initialState()
}

let seq = Date.now()
const uid = (p: string) => `${p}${(seq++).toString(36)}`

function createActions(set: (fn: (s: PortalState) => PortalState) => void, get: () => PortalState, toast: (t: string, undo?: () => void) => void) {
  const notify = (s: PortalState, n: Omit<Notification, 'id' | 'read' | 'createdAt'>): PortalState =>
    ({ ...s, notifications: [{ ...n, id: uid('n'), read: false, createdAt: nowISO() }, ...s.notifications] })
  const log = (s: PortalState, employeeId: string, text: string, by: string, kind: HistoryEvent['kind']): PortalState =>
    ({ ...s, history: [{ id: uid('h'), employeeId, text, by, at: nowISO(), kind }, ...s.history] })
  const emp = (id: string) => get().employees.find(e => e.id === id)!
  const hrName = () => fullName(emp(seed.CURRENT_HR_ID))
  const approverName = () => fullName(emp(seed.APPROVER_ID))
  const roleName = (id?: string) => get().roles.find(r => r.id === id)?.name ?? 'no role'
  const withUndo = (text: string) => { const snapshot = get(); toast(text, () => set(() => snapshot)) }

  return {
    // ---------- Leave ----------
    createLeave(data: { employeeId: string; type: LeaveType; from: string; to: string; halfDay?: boolean; note?: string }, byHr = false) {
      const e = emp(data.employeeId)
      const days = data.halfDay ? 0.5 : workingDays(data.from, data.to, e.country)
      const req: LeaveRequest = { id: uid('r'), ...data, days, status: byHr ? 'approved' : 'pending', createdAt: nowISO(), createdBy: byHr ? seed.CURRENT_HR_ID : data.employeeId, ...(byHr ? { decidedBy: seed.CURRENT_HR_ID, decidedAt: nowISO() } : {}) }
      set(s => {
        let n = { ...s, leaveRequests: [req, ...s.leaveRequests] }
        n = byHr
          ? notify(n, { to: e.id, text: `HR added ${data.type.toLowerCase()} for you: ${range(data.from, data.to, false)}`, meta: 'Vacation', link: '/me/vacation' })
          : notify(n, { to: 'hr', text: `${fullName(e)} requests ${data.type}`, meta: 'Vacation', link: '/admin/vacation/requests', fromId: e.id })
        return n
      })
      withUndo(byHr ? `${data.type} added for ${fullName(e)}` : `Request sent · ${days} working day${days === 1 ? '' : 's'}`)
      return req
    },
    decideLeave(id: string, decision: 'approved' | 'declined', comment?: string) {
      const r = get().leaveRequests.find(x => x.id === id)!; const e = emp(r.employeeId)
      set(s => notify({ ...s, leaveRequests: s.leaveRequests.map(x => x.id === id ? { ...x, status: decision, decisionComment: comment, decidedBy: seed.APPROVER_ID, decidedAt: nowISO() } : x) },
        { to: e.id, text: decision === 'approved' ? `Your ${r.type.toLowerCase()} ${range(r.from, r.to, false)} was approved` : `Your ${r.type.toLowerCase()} ${range(r.from, r.to, false)} was declined — see the comment`, meta: 'Vacation', link: '/me/vacation' }))
      withUndo(`${fullName(e)}’s ${r.type.toLowerCase()} ${decision}`)
    },
    cancelLeave(id: string) {
      set(s => ({ ...s, leaveRequests: s.leaveRequests.map(x => x.id === id ? { ...x, status: 'cancelled' } : x) }))
      withUndo('Request cancelled')
    },
    deleteLeave(id: string) { set(s => ({ ...s, leaveRequests: s.leaveRequests.filter(x => x.id !== id) })); withUndo('Request deleted') },

    // ---------- Profile ----------
    /** HR edits — applied immediately and logged. */
    updateEmployee(id: string, patch: Partial<Employee>) {
      const before = emp(id)
      set(s => {
        let n = { ...s, employees: s.employees.map(e => e.id === id ? { ...e, ...patch } : e) }
        for (const k of Object.keys(patch) as (keyof Employee)[]) if (String(before[k] ?? '') !== String(patch[k] ?? '')) n = log(n, id, k === 'roleId' ? `Portal role: ${roleName(before.roleId)} → ${roleName(patch.roleId)}` : `${String(k)} changed`, hrName(), 'personal')
        return n
      })
      toast('Changes saved')
    },
    /** Employee edits — go to the approver first. */
    submitProfileChanges(employeeId: string, changes: { field: keyof Employee; label: string; oldValue: string; newValue: string; value?: string; note?: string }[]) {
      if (!changes.length) return
      const e = emp(employeeId)
      set(s => notify({ ...s, profileChanges: [...s.profileChanges.filter(c => !(c.employeeId === employeeId && c.status === 'pending' && changes.some(x => x.field === c.field))),
        ...changes.map(c => ({ ...c, id: uid('pc'), employeeId, status: 'pending' as const, createdAt: nowISO() }))] },
        { to: 'hr', text: `${fullName(e)} requested profile changes`, meta: 'Profile changes', link: `/admin/employees/${employeeId}`, fromId: employeeId }))
      toast('Sent for approval')
    },
    decideProfileChanges(ids: string[], decision: 'approved' | 'rejected', comment?: string) {
      const list = get().profileChanges.filter(c => ids.includes(c.id)); if (!list.length) return
      const e = emp(list[0].employeeId)
      set(s => {
        let n: PortalState = { ...s, profileChanges: s.profileChanges.map(c => ids.includes(c.id) ? { ...c, status: decision, comment } : c) }
        if (decision === 'approved') {
          const patch = Object.fromEntries(list.map(c => [c.field, c.value ?? c.newValue]))
          n = { ...n, employees: n.employees.map(x => x.id === e.id ? { ...x, ...patch } : x) }
          for (const c of list) n = log(n, e.id, `${c.label}: ${c.oldValue} → ${c.newValue}`, approverName(), 'personal')
        }
        return notify(n, { to: e.id, text: decision === 'approved' ? `Your changes were approved: ${list.map(c => c.label.toLowerCase()).join(', ')}` : `Your change was rejected: ${list.map(c => c.label.toLowerCase()).join(', ')} — see the comment`, meta: 'Profile', link: '/me/profile' })
      })
      withUndo(decision === 'approved' ? `${list.length} change${list.length > 1 ? 's' : ''} approved` : `${list.length} change${list.length > 1 ? 's' : ''} rejected`)
    },

    // ---------- Documents ----------
    uploadDocument(data: { employeeId: string; type: EmployeeDocument['type']; name?: string; fileName: string; fileId?: string; sizeKb: number; validUntil?: string }, by: 'employee' | 'hr') {
      const e = emp(data.employeeId)
      set(s => {
        const existing = s.documents.find(d => d.employeeId === data.employeeId && d.category === 'required' && d.type === data.type && data.type !== 'Other')
        const patch: Partial<EmployeeDocument> = { fileName: data.fileName, fileId: data.fileId, sizeKb: data.sizeKb, uploadedAt: nowISO(), uploadedBy: by, status: by === 'hr' ? 'approved' : 'review', validUntil: data.validUntil, comment: undefined, dueDate: undefined }
        const documents = existing
          ? s.documents.map(d => d.id === existing.id ? { ...d, ...patch } : d)
          : [...s.documents, { id: uid('d'), employeeId: data.employeeId, type: data.type, name: data.name ?? data.type, category: data.type === 'Other' ? 'other' as const : 'required' as const, ...patch } as EmployeeDocument]
        let n = log({ ...s, documents }, e.id, `Document uploaded: ${data.name ?? data.type}`, by === 'hr' ? hrName() : 'employee', 'document')
        n = by === 'employee'
          ? notify(n, { to: 'hr', text: `${fullName(e)} uploaded ${data.name ?? data.type}`, meta: 'Documents', link: `/admin/employees/${e.id}/documents`, fromId: e.id })
          : notify(n, { to: e.id, text: `HR added a document: ${data.name ?? data.type}`, meta: 'Documents', link: '/me/documents' })
        return n
      })
      toast(by === 'employee' ? 'Uploaded — HR will check it' : 'Document added')
    },
    decideDocument(id: string, decision: 'approved' | 'rejected', opts: { comment?: string; requestNew?: boolean; dueDate?: string } = {}) {
      const d = get().documents.find(x => x.id === id)!; const e = emp(d.employeeId)
      set(s => notify({ ...s, documents: s.documents.map(x => x.id === id ? { ...x, status: decision, comment: opts.comment, dueDate: opts.requestNew ? opts.dueDate : undefined } : x) },
        { to: e.id, text: decision === 'approved' ? `${d.name} was approved` : `${d.name} was rejected — please upload a new file`, meta: 'Documents', link: '/me/documents' }))
      withUndo(decision === 'approved' ? `${d.name} approved` : `${d.name} rejected`)
    },
    deleteDocument(id: string) {
      const d = get().documents.find(x => x.id === id)!
      set(s => ({ ...s, documents: d.category === 'other' ? s.documents.filter(x => x.id !== id)
        : s.documents.map(x => x.id === id ? { ...x, status: 'missing', fileName: undefined, fileId: undefined, sizeKb: undefined, uploadedAt: undefined, uploadedBy: undefined, validUntil: undefined } : x) }))
      withUndo(`${d.name} deleted`)
    },
    requestDocument(id: string, opts: { dueDate: string; message?: string }) {
      const d = get().documents.find(x => x.id === id)!; const e = emp(d.employeeId)
      set(s => log(notify({ ...s, documents: s.documents.map(x => x.id === id ? { ...x, dueDate: opts.dueDate, comment: opts.message || x.comment } : x) },
        { to: e.id, text: `Please upload ${d.name} by ${dmy(opts.dueDate)}`, meta: 'Documents', link: '/me/documents' }), e.id, `${d.name} requested`, hrName(), 'reminder'))
      toast(`Request sent to ${e.firstName}`)
    },

    // ---------- People ----------
    sendReminder(employeeIds: string[], message?: string) {
      set(s => employeeIds.reduce((n, id) => log(notify(n, { to: id, text: message ? `Reminder from HR: ${message}` : 'HR reminds you to complete your profile and documents', meta: 'Profile', link: '/me/profile' }), id, 'Reminder sent: missing items', hrName(), 'reminder'), s))
      toast(employeeIds.length > 1 ? `Reminders sent to ${employeeIds.length} employees` : `Reminder sent to ${emp(employeeIds[0]).firstName}`)
    },
    archiveEmployee(id: string, opts: { date: string; reason: string }) {
      set(s => log({ ...s, employees: s.employees.map(e => e.id === id ? { ...e, status: 'archived', archivedAt: opts.date, archiveReason: opts.reason } : e) }, id, `Archived · ${opts.reason}`, hrName(), 'job'))
      withUndo(`${fullName(emp(id))} archived`)
    },
    restoreEmployee(id: string) {
      set(s => log({ ...s, employees: s.employees.map(e => e.id === id ? { ...e, status: 'active', archivedAt: undefined, archiveReason: undefined } : e) }, id, 'Restored from archive', hrName(), 'job'))
      toast(`${fullName(emp(id))} restored`)
    },
    addEmployee(data: Omit<Employee, 'id' | 'status'>) {
      const id = uid('e')
      const e: Employee = { ...data, id, status: 'active' }
      set(s => {
        const docs = s.documentRules[e.officeType].filter(r => r.kind === 'Document' && r.required && (!r.countries || r.countries.includes(e.country)))
          .map(r => ({ id: uid('d'), employeeId: id, type: r.item as EmployeeDocument['type'], name: r.item, status: 'missing' as const, category: 'required' as const }))
        return log({ ...s, employees: [...s.employees, e], documents: [...s.documents, ...docs] }, id, `Hired · ${e.employment} · ${e.city}`, hrName(), 'job')
      })
      toast(`${fullName(e)} added · invite sent`)
      return id
    },

    // ---------- IT Assets ----------
    saveAsset(a: Omit<Asset, 'id'> & { id?: string }) {
      set(s => a.id ? { ...s, assets: s.assets.map(x => x.id === a.id ? { ...x, ...a } as Asset : x) } : { ...s, assets: [{ ...a, id: uid('a') } as Asset, ...s.assets] })
      toast(a.id ? 'Asset saved' : 'Asset added')
    },
    deleteAsset(id: string) { set(s => ({ ...s, assets: s.assets.filter(x => x.id !== id) })); withUndo('Asset deleted') },
    // ---------- News ----------
    savePost(p: Omit<Post, 'id' | 'likes' | 'comments'> & { id?: string }) {
      set(s => p.id ? { ...s, posts: s.posts.map(x => x.id === p.id ? { ...x, ...p } as Post : x) } : { ...s, posts: [{ ...p, id: uid('p'), likes: [], comments: [] } as Post, ...s.posts] })
      toast(p.status === 'Draft' ? 'Draft saved' : p.status === 'Scheduled' ? 'Post scheduled' : 'Post published')
    },
    deletePost(id: string) { set(s => ({ ...s, posts: s.posts.filter(p => p.id !== id) })); withUndo('Post deleted') },
    togglePin(id: string) { set(s => ({ ...s, posts: s.posts.map(p => p.id === id ? { ...p, pinned: !p.pinned } : p) })) },
    toggleLike(id: string, userId: string) { set(s => ({ ...s, posts: s.posts.map(p => p.id === id ? { ...p, likes: p.likes.includes(userId) ? p.likes.filter(x => x !== userId) : [...p.likes, userId] } : p) })) },
    addComment(id: string, authorId: string, text: string) { set(s => ({ ...s, posts: s.posts.map(p => p.id === id ? { ...p, comments: [...p.comments, { id: uid('c'), authorId, text, createdAt: nowISO() }] } : p) })) },

    // ---------- Notifications ----------
    markAllRead(to: 'hr' | string) { set(s => ({ ...s, notifications: s.notifications.map(n => n.to === to ? { ...n, read: true } : n) })) },
    markRead(id: string) { set(s => ({ ...s, notifications: s.notifications.map(n => n.id === id ? { ...n, read: true } : n) })) },

    // ---------- Settings ----------
    setRule(office: OfficeType, item: string, patch: { required?: boolean; expiryCheck?: boolean }) {
      set(s => ({ ...s, documentRules: { ...s.documentRules, [office]: s.documentRules[office].map(r => r.item === item ? { ...r, ...patch } : r) } }))
    },
    saveDepartment(d: Partial<Department> & { name: string }) {
      set(s => d.id ? { ...s, departments: s.departments.map(x => x.id === d.id ? { ...x, ...d } : x) } : { ...s, departments: [...s.departments, { id: uid('dep'), name: d.name, headId: d.headId }] })
      toast(d.id ? 'Department saved' : 'Department added')
    },
    deleteDepartment(id: string) { set(s => ({ ...s, departments: s.departments.filter(x => x.id !== id) })); withUndo('Department deleted') },
    /** Create or edit a role. `memberIds` is the complete list of active employees who have it; an employee has one role at most. */
    saveRole(r: { id?: string; name: string; sections: Section[] }, memberIds?: string[]) {
      const id = r.id ?? uid('role')
      set(s => {
        let n: PortalState = { ...s, roles: r.id ? s.roles.map(x => x.id === id ? { ...x, name: r.name, sections: r.sections } : x) : [...s.roles, { id, name: r.name, sections: r.sections }] }
        if (!memberIds) return n
        const nameOf = (x?: string) => n.roles.find(y => y.id === x)?.name ?? 'no role'
        for (const e of s.employees.filter(x => x.status === 'active')) {
          const next = memberIds.includes(e.id) ? id : e.roleId === id ? undefined : e.roleId
          if (next !== e.roleId) n = log({ ...n, employees: n.employees.map(x => x.id === e.id ? { ...x, roleId: next } : x) }, e.id, `Portal role: ${nameOf(e.roleId)} → ${nameOf(next)}`, hrName(), 'personal')
        }
        return n
      })
      toast(r.id ? 'Role saved' : `Role “${r.name}” created`)
    },
    deleteRole(id: string) {
      const name = roleName(id)
      set(s => ({ ...s, roles: s.roles.filter(r => r.id !== id), employees: s.employees.map(e => e.roleId === id ? { ...e, roleId: undefined } : e) }))
      withUndo(`Role “${name}” deleted`)
    },
    setIntegration(id: string, connected: boolean) { set(s => ({ ...s, integrations: s.integrations.map(i => i.id === id ? { ...i, connected, actionLabel: connected ? 'Manage' : 'Connect' } : i) })); toast(connected ? 'Connected' : 'Disconnected') },
    resetDemo() { set(() => initialState()); toast('Demo data restored') },
  }
}

export type Actions = ReturnType<typeof createActions>
interface Ctx { state: PortalState; actions: Actions; toasts: Toast[]; dismissToast: (id: string) => void }
const PortalContext = createContext<Ctx | null>(null)

export function PortalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PortalState>(load)
  const ref = useRef(state); ref.current = state
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismissToast = useCallback((id: string) => setToasts(t => t.filter(x => x.id !== id)), [])
  const toast = useCallback((text: string, undo?: () => void) => {
    const id = uid('t'); setToasts(t => [...t.slice(-2), { id, text, undo }]); setTimeout(() => dismissToast(id), 5000)
  }, [dismissToast])
  const set = useCallback((fn: (s: PortalState) => PortalState) => setState(s => { const n = fn(s); ref.current = n; return n }), [])
  const actions = useMemo(() => createActions(set, () => ref.current, toast), [set, toast])
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* ignore */ } }, [state])
  return <PortalContext.Provider value={{ state, actions, toasts, dismissToast }}>{children}</PortalContext.Provider>
}

export function usePortal() {
  const c = useContext(PortalContext)
  if (!c) throw new Error('usePortal must be used inside <PortalProvider>')
  return c
}
