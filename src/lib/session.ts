/**
 * Who is using the portal. In the prototype the URL decides the mode:
 *   /admin/*  → "HR admin" (Nataliia Ukho, role Administrator)
 *   /me/*     → "My space" (Volodymyr Dzhevaha, employee)
 * In production this comes from the SSO session; the "My space / HR admin" switch is shown only to users with a portal role.
 */
import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { APPROVER_ID, CURRENT_EMPLOYEE_ID, CURRENT_HR_ID } from '../data/seed'
import { usePortal } from '../store/PortalStore'
import { canOpen, cleanPath } from './selectors'

export type Mode = 'admin' | 'me'

/** Prototype only: who is signed in to the admin side — Nataliia (HR) or Illya Tkachuk (the only approver). */
const AS_KEY = 'icit-admin-as'
const listeners = new Set<() => void>()
export function setAdminUser(id: string) { localStorage.setItem(AS_KEY, id); listeners.forEach(l => l()) }
const getAdminUser = () => localStorage.getItem(AS_KEY) === APPROVER_ID ? APPROVER_ID : CURRENT_HR_ID
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

export function useSession() {
  const { pathname } = useLocation()
  const { state } = usePortal()
  const mode: Mode = cleanPath(pathname).startsWith('/admin') ? 'admin' : 'me'
  const adminId = useSyncExternalStore(subscribe, getAdminUser)
  const userId = mode === 'admin' ? adminId : CURRENT_EMPLOYEE_ID
  const user = state.employees.find(e => e.id === userId)!
  const inbox = mode === 'admin' ? 'hr' : userId
  /** Vacation requests and profile changes are approved by the approver only (iteration 1: one person, APPROVER_ID). */
  const canApprove = mode === 'admin' && userId === APPROVER_ID
  const role = state.roles.find(r => r.id === user.roleId)
  /** What the role may see in the shared places: Dashboard, Inbox, search. The approver always sees the requests to approve. */
  const sees = { employees: canOpen(role, '/admin/employees'), vacation: canOpen(role, '/admin/vacation') }
  return { mode, userId, user, inbox, canApprove, role, sees, base: mode === 'admin' ? '/admin' : '/me' }
}

const query = '(max-width: 767px)'
export function useIsMobile() {
  const [m, setM] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query); const on = () => setM(mq.matches)
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on)
  }, [])
  return m
}

/** Counters used in navigation badges. */
export function useCounters() {
  const { state } = usePortal()
  const { canApprove, sees } = useSession()
  const pendingLeave = !sees.vacation && !canApprove ? 0 : state.leaveRequests.filter(r => r.status === 'pending').length
  const pendingChanges = !sees.employees && !canApprove ? 0 : new Set(state.profileChanges.filter(c => c.status === 'pending').map(c => c.employeeId)).size
  const docsToReview = !sees.employees ? 0 : state.documents.filter(d => d.status === 'review').length
  return { pendingLeave, pendingChanges, docsToReview, approvals: pendingLeave + pendingChanges + docsToReview }
}
