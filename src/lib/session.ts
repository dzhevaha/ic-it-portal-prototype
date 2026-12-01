/**
 * Who is using the portal. In the prototype the URL decides the mode:
 *   /admin/*  → "HR admin" (Nataliia Ukho, roles admin + hr)
 *   /me/*     → "My space" (Volodymyr Dzhevaha, employee)
 * In production this comes from the SSO session; the "My space / HR admin" switch is shown only to users with an HR/admin role.
 */
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CURRENT_EMPLOYEE_ID, CURRENT_HR_ID } from '../data/seed'
import { usePortal } from '../store/PortalStore'

export type Mode = 'admin' | 'me'

export function useSession() {
  const { pathname } = useLocation()
  const { state } = usePortal()
  const mode: Mode = pathname.startsWith('/admin') ? 'admin' : 'me'
  const userId = mode === 'admin' ? CURRENT_HR_ID : CURRENT_EMPLOYEE_ID
  const user = state.employees.find(e => e.id === userId)!
  const inbox = mode === 'admin' ? 'hr' : userId
  return { mode, userId, user, inbox, base: mode === 'admin' ? '/admin' : '/me' }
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
  const pendingLeave = state.leaveRequests.filter(r => r.status === 'pending').length
  const pendingChanges = new Set(state.profileChanges.filter(c => c.status === 'pending').map(c => c.employeeId)).size
  const docsToReview = state.documents.filter(d => d.status === 'review').length
  return { pendingLeave, pendingChanges, docsToReview, approvals: pendingLeave + pendingChanges + docsToReview }
}
