/** Pure functions that derive UI data from the store state. Keep business rules here, not in components. */
import type { Employee, EmployeeDocument, LeaveRequest, PortalRole, Section } from '../types'
import { VACATION_DAYS_PER_YEAR, type Rule } from '../data/seed'
import { today } from './date'

export const fullName = (e?: Pick<Employee, 'firstName' | 'lastName'>) => (e ? `${e.firstName} ${e.lastName}` : '—')
export const initials = (e?: Pick<Employee, 'firstName' | 'lastName'>) => (e ? `${e.firstName[0]}${e.lastName[0]}`.toUpperCase() : '?')

/** Required profile fields that are empty, according to the document rules of the employee's office type. */
export function missingFields(e: Employee, rules: Rule[]): string[] {
  const applies = (item: string) => {
    const r = rules.find(x => x.item === item)
    return !!r && r.required && (!r.countries || r.countries.includes(e.country))
  }
  const out: string[] = []
  if (applies('International passport') && !e.intlPassportExpiry) out.push('International passport expiry')
  if (applies('Emergency contact') && (!e.emergencyName || !e.emergencyPhone)) out.push('Emergency contact')
  if (applies('Bank account (IBAN)') && !e.iban) out.push('Bank account (IBAN)')
  if (applies('Tax class') && !e.taxClass) out.push('Tax class')
  if (!e.taxId) out.push('Tax ID')
  if (!e.address || e.address === '—') out.push('Address')
  return out
}

/** Required documents that are missing or were rejected (under review counts as provided). */
export function missingDocs(e: Employee, docs: EmployeeDocument[]): EmployeeDocument[] {
  return docs.filter(d => d.employeeId === e.id && d.category === 'required' && (d.status === 'missing' || d.status === 'rejected'))
}

export function completeness(e: Employee, docs: EmployeeDocument[], rules: Rule[]) {
  const fields = missingFields(e, rules)
  const mdocs = missingDocs(e, docs)
  const required = docs.filter(d => d.employeeId === e.id && d.category === 'required').length + 8
  const missing = fields.length + mdocs.length
  return { fields, docs: mdocs, missing, percent: Math.max(0, Math.round((1 - missing / required) * 100)) }
}

/** Paid vacation this year. `left` counts approved days only (pending requests are not deducted until approved). */
/** The current year, "2026". */
export const thisYear = () => today().slice(0, 4)

/** Paid vacation balance for one calendar year. A request belongs to the year it starts in. */
export function balance(e: Employee, requests: LeaveRequest[], year = thisYear()) {
  const mine = requests.filter(r => r.employeeId === e.id && r.type === 'Paid vacation' && r.from.startsWith(year))
  const used = mine.filter(r => r.status === 'approved').reduce((a, r) => a + r.days, 0)
  const entitlement = VACATION_DAYS_PER_YEAR
  return { entitlement, used, left: entitlement - used }
}

export const countDays = (requests: LeaveRequest[], employeeId: string, type: LeaveRequest['type'], year = thisYear()) =>
  requests.filter(r => r.employeeId === employeeId && r.type === type && r.status === 'approved' && r.from.startsWith(year)).reduce((a, r) => a + r.days, 0)

/** Years to choose from: from the first working year (or the first request) to the current year, later if something is already planned. */
export function leaveYears(e: Employee, requests: LeaveRequest[]) {
  const years = [thisYear(), e.workFrom.slice(0, 4), ...requests.filter(r => r.employeeId === e.id).map(r => r.from.slice(0, 4))].filter(Boolean).sort()
  return { first: years[0], last: years[years.length - 1] }
}

/** Is the employee absent on a date (approved leave, any type)? */
export const absenceOn = (requests: LeaveRequest[], employeeId: string, date: string) =>
  requests.find(r => r.employeeId === employeeId && r.status === 'approved' && r.from <= date && r.to >= date)

export const leaveIcon = (t: LeaveRequest['type']) => (t === 'Sick leave' ? 'medical_services' : t === 'Unpaid leave' ? 'event_busy' : 'flight')
export const statusTone = (s: string) =>
  ({ pending: 'warning', approved: 'success', declined: 'danger', cancelled: 'neutral', review: 'warning', rejected: 'danger', missing: 'accent' } as Record<string, string>)[s] ?? 'neutral'
export const statusLabel = (s: string) =>
  ({ pending: 'Pending', approved: 'Approved', declined: 'Declined', cancelled: 'Cancelled', review: 'To review', rejected: 'Rejected', missing: 'Missing' } as Record<string, string>)[s] ?? s

/** Sections a role can open, in menu order. */
export const SECTIONS: { id: Section; label: string }[] = [
  { id: 'employees', label: 'Employees' }, { id: 'vacation', label: 'Vacation' }, { id: 'news', label: 'News & posts' }, { id: 'assets', label: 'IT Assets' },
]
export const sectionNames = (r: PortalRole) => [...SECTIONS.filter(s => r.sections.includes(s.id)).map(s => s.label), ...(r.system ? ['Settings'] : [])].join(' · ')

const SECTION_ICON: Record<Section, string> = { employees: 'group', vacation: 'flight', news: 'article', assets: 'devices' }
/** Icon in the role list, chosen by what the role opens, so new roles get a fitting one too. One section → the icon of that section. */
export function roleIcon(r: PortalRole) {
  if (r.system) return 'admin_panel_settings'
  if (r.sections.length === 1) return SECTION_ICON[r.sections[0]]
  if (!r.sections.includes('employees')) return 'domain'
  return r.sections.length === SECTIONS.length ? 'badge' : 'manage_accounts'
}

/** Same comparison as the router: case-insensitive, no double or trailing slashes. */
export const cleanPath = (path: string) => path.toLowerCase().replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1')

/** Dashboard, Inbox and the personal pages are open to everyone in the admin area; their content is filtered by the role. */
const OPEN_PATHS = ['', 'inbox', 'notifications', 'search', 'me']

/** Which links to show. Access itself is checked by <RequireSection> on the routes. Can the role open this path? Settings only for Administrator, sections by role, anything unknown under /admin is closed. */
export const canOpen = (role: PortalRole | undefined, path: string) => {
  const [root, page = ''] = cleanPath(path).split('/').slice(1)
  if (root !== 'admin') return true
  if (page === 'settings') return !!role?.system
  return OPEN_PATHS.includes(page) || !!role?.sections.some(s => s === page)
}
