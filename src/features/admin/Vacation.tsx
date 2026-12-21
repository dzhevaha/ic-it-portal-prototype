/** HR vacation: team calendar (month timeline), requests to approve, balances. */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import type { LeaveRequest, LeaveStatus, OfficeType } from '../../types'
import { balance, fullName, initials, leaveIcon } from '../../lib/selectors'
import { addDays, holidayName, isWeekend, monthYear, parse, today, toISO } from '../../lib/date'
import { holidays } from '../../data/seed'
import { Avatar, Badge, Button, Empty, Icon, IconButton } from '../../components/ui/basics'
import { SearchInput } from '../../components/ui/forms'
import { FilterChip, Segment, Tabs } from '../../components/ui/navigation'
import { Dialog } from '../../components/ui/overlays'
import { useSession } from '../../lib/session'
import { NewLeaveDialog, ReviewLeaveDrawer } from '../shared/dialogs'
import { LeaveRow, PageHeader } from '../shared/parts'
import { useIsMobile } from '../../lib/session'

type Tab = 'calendar' | 'requests' | 'balances'
export const LEAVE_COLORS: Record<LeaveRequest['type'], string> = { 'Paid vacation': 'brand', 'Sick leave': 'danger', 'Unpaid leave': 'neutral' }

export function AdminVacation() {
  const { tab = 'calendar' } = useParams()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const { state } = usePortal()
  const [add, setAdd] = useState<{ employeeId?: string; from?: string } | null>(params.get('add') ? {} : null)
  const [cal, setCal] = useState(false)
  useEffect(() => { if (params.get('add')) { setAdd({}); setParams({}, { replace: true }) } }, [params, setParams])
  const pending = state.leaveRequests.filter(r => r.status === 'pending').length
  return (
    <div className="page">
      <PageHeader title="Vacation" subtitle="Team absences, requests and balances"
        actions={<><Button icon="event" onClick={() => setCal(true)}>Holiday calendars</Button><Button variant="primary" icon="add" onClick={() => setAdd({})}>Add absence</Button></>} />
      <Tabs value={tab as Tab} onChange={t => nav(t === 'calendar' ? '/admin/vacation' : `/admin/vacation/${t}`)} items={[{ value: 'calendar', label: 'Calendar' }, { value: 'requests', label: 'Requests', count: pending }, { value: 'balances', label: 'Balances' }]} />
      {tab === 'calendar' && <Calendar onAdd={(employeeId, from) => setAdd({ employeeId, from })} />}
      {tab === 'requests' && <Requests />}
      {tab === 'balances' && <Balances />}
      {add && <NewLeaveDialog byHr employeeId={add.employeeId} initial={add.from ? { from: add.from, to: add.from } : undefined} onClose={() => setAdd(null)} />}
      {cal && <HolidayDialog onClose={() => setCal(false)} />}
    </div>
  )
}

function usePeopleFilter() {
  const { state } = usePortal()
  const [q, setQ] = useState('')
  const [office, setOffice] = useState<string[]>([])
  const [dep, setDep] = useState<string[]>([])
  const people = state.employees.filter(e => e.status === 'active' && (!q || fullName(e).toLowerCase().includes(q.toLowerCase()))
    && (!office.length || office.includes(e.officeType)) && (!dep.length || dep.includes(e.departmentId)))
  const bar = (
    <div className="row wrap">
      <div style={{ flex: '1 1 240px', maxWidth: 320 }}><SearchInput value={q} onChange={setQ} placeholder="Search employee" /></div>
      <FilterChip label="Office type" options={(['Internal', 'External'] as OfficeType[]).map(o => ({ value: o, label: o }))} value={office} onChange={setOffice} />
      <FilterChip label="Department" multi options={state.departments.map(d => ({ value: d.id, label: d.name, n: state.employees.filter(e => e.status === 'active' && e.departmentId === d.id).length }))} value={dep} onChange={setDep} />
    </div>
  )
  return { people, bar, q }
}

/* ------------------------------ Calendar ------------------------------ */
function Calendar({ onAdd }: { onAdd: (employeeId: string, from: string) => void }) {
  const { state } = usePortal()
  const mobile = useIsMobile()
  const [month, setMonth] = useState(today().slice(0, 7) + '-01')
  const [review, setReview] = useState<string | null>(null)
  const { people, bar } = usePeopleFilter()
  const days = useMemo(() => {
    const d = parse(month); const out: string[] = []
    for (let x = new Date(d); x.getUTCMonth() === d.getUTCMonth(); x.setUTCDate(x.getUTCDate() + 1)) out.push(toISO(x))
    return out
  }, [month])
  const shift = (n: number) => { const d = parse(month); d.setUTCMonth(d.getUTCMonth() + n); setMonth(toISO(d)) }
  const last = days[days.length - 1]
  const reqs = state.leaveRequests.filter(r => (r.status === 'approved' || r.status === 'pending') && r.from <= last && r.to >= month)
  if (mobile) return <><MobileCalendar people={people.map(p => p.id)} bar={bar} onReview={setReview} />{review && <ReviewLeaveDrawer requestId={review} onClose={() => setReview(null)} />}</>
  return (
    <>
      <div className="row wrap between">
        {bar}
        <div className="row">
          <IconButton icon="chevron_left" label="Previous month" onClick={() => shift(-1)} />
          <b className="t-body-m" style={{ minWidth: 140, textAlign: 'center' }}>{monthYear(month)}</b>
          <IconButton icon="chevron_right" label="Next month" onClick={() => shift(1)} />
          <Button size="s" onClick={() => setMonth(today().slice(0, 7) + '-01')}>Today</Button>
        </div>
      </div>
      <div className="row wrap t-caption c-secondary" style={{ gap: 14 }}>
        {Object.entries(LEAVE_COLORS).map(([t, c]) => <span key={t} className="row" style={{ gap: 4 }}><span className={`cal-key ${c}`} /><Icon name={leaveIcon(t as LeaveRequest['type'])} size={14} />{t}</span>)}
        <span className="row" style={{ gap: 4 }}><span className="cal-key pending" />Pending</span>
        <span className="row" style={{ gap: 4 }}><span className="cal-key holiday" />Public holiday</span>
      </div>
      <section className="card cal" style={{ ['--days' as string]: days.length }}>
        <div className="cal-row cal-head">
          <div className="cal-name t-label c-tertiary">{people.length} employees</div>
          {days.map(d => <div key={d} className={`cal-day ${isWeekend(d) ? 'we' : ''} ${d === today() ? 'today' : ''}`}><span className="t-caption c-tertiary">{['S', 'M', 'T', 'W', 'T', 'F', 'S'][parse(d).getUTCDay()]}</span><b className="t-caption-m">{Number(d.slice(8))}</b></div>)}
        </div>
        {people.map(e => {
          const mine = reqs.filter(r => r.employeeId === e.id)
          return (
            <div key={e.id} className="cal-row">
              <div className="cal-name"><Avatar text={initials(e)} size={24} /><span className="t-small truncate">{fullName(e)}</span></div>
              {days.map(d => {
                const h = holidayName(d, e.country)
                return <button key={d} className={`cal-cell ${isWeekend(d) ? 'we' : ''} ${h ? 'holiday' : ''} ${d === today() ? 'today' : ''}`} title={h ? `${h} (${e.country})` : `Add absence for ${e.firstName} on ${d}`} onClick={() => onAdd(e.id, d)} />
              })}
              {mine.map(r => {
                const from = r.from < month ? month : r.from; const to = r.to > last ? last : r.to
                const start = Number(from.slice(8)); const len = Number(to.slice(8)) - start + 1
                return <button key={r.id} className={`cal-bar ${LEAVE_COLORS[r.type]} ${r.status === 'pending' ? 'pending' : ''}`} style={{ gridColumn: `${start + 1} / span ${len}` }} title={`${r.type} · ${r.status}`} onClick={() => setReview(r.id)}>
                  <Icon name={leaveIcon(r.type)} size={14} />{len > 2 && <span className="truncate">{r.days} d</span>}
                </button>
              })}
            </div>
          )
        })}
        {!people.length && <Empty icon="person_search" title="Nobody matches the filters" />}
      </section>
      {review && <ReviewLeaveDrawer requestId={review} onClose={() => setReview(null)} />}
    </>
  )
}

/** Mobile: agenda of the next 30 days instead of a wide timeline. */
function MobileCalendar({ people, bar, onReview }: { people: string[]; bar: ReactNode; onReview: (id: string) => void }) {
  const { state } = usePortal()
  const end = addDays(today(), 45)
  const list = state.leaveRequests.filter(r => people.includes(r.employeeId) && (r.status === 'approved' || r.status === 'pending') && r.to >= today() && r.from <= end).sort((a, b) => a.from.localeCompare(b.from))
  return (
    <>
      {bar}
      <span className="t-label c-tertiary">Next 45 days</span>
      <section className="card">{list.map(r => <LeaveRow key={r.id} r={r} who onClick={() => onReview(r.id)} />)}{!list.length && <Empty icon="flight" title="No absences" />}</section>
    </>
  )
}

/* ------------------------------ Requests ------------------------------ */
function Requests() {
  const { state, actions } = usePortal()
  const { canApprove } = useSession()
  const [status, setStatus] = useState<LeaveStatus | 'all'>('pending')
  const [review, setReview] = useState<string | null>(null)
  const { people, bar } = usePeopleFilter()
  const ids = people.map(p => p.id)
  const base = state.leaveRequests.filter(r => ids.includes(r.employeeId))
  const list = base.filter(r => status === 'all' || r.status === status).sort((a, b) => (status === 'pending' ? a.from.localeCompare(b.from) : b.createdAt.localeCompare(a.createdAt)))
  const n = (s: LeaveStatus) => base.filter(r => r.status === s).length
  return (
    <>
      <div className="row wrap between">{bar}
        <Segment items={[{ value: 'pending', label: 'Pending', n: n('pending') }, { value: 'approved', label: 'Approved', n: n('approved') }, { value: 'declined', label: 'Declined', n: n('declined') }, { value: 'all', label: 'All' }]} value={status} onChange={setStatus} />
      </div>
      <section className="card">
        {list.map(r => <LeaveRow key={r.id} r={r} who onClick={() => setReview(r.id)}
          actions={r.status === 'pending' && canApprove ? <span className="row" onClick={ev => ev.stopPropagation()}><Button size="s" onClick={() => setReview(r.id)}>Decline</Button><Button size="s" variant="primary" icon="check" onClick={() => actions.decideLeave(r.id, 'approved')}>Approve</Button></span> : r.status === 'pending' ? <span className="t-caption c-secondary" style={{ whiteSpace: 'nowrap' }}>Waiting for Illya Tkachuk</span> : undefined} />)}
        {!list.length && <Empty icon="task_alt" title={status === 'pending' ? 'No pending requests' : 'Nothing here'} text={status === 'pending' ? 'New requests from employees appear here.' : undefined} />}
      </section>
      {review && <ReviewLeaveDrawer requestId={review} onClose={() => setReview(null)} />}
    </>
  )
}

/* ------------------------------ Balances ------------------------------ */
function Balances() {
  const { state } = usePortal()
  const nav = useNavigate()
  const mobile = useIsMobile()
  const { people, bar } = usePeopleFilter()
  const rows = people.map(e => ({ e, b: balance(e, state.leaveRequests, state.vacationPolicies.find(p => p.officeType === e.officeType)) }))
  return (
    <>
      {bar}
      <section className="card">
        {mobile ? rows.map(({ e, b }) => (
          <div key={e.id} className="list-row clickable" onClick={() => nav(`/admin/employees/${e.id}/vacation`)}>
            <Avatar text={initials(e)} /><div className="grow col" style={{ gap: 0 }}><span className="t-small-m">{fullName(e)}</span><span className="t-caption c-secondary">{b.used} used</span></div>
            <b className="t-body-m">{b.left}</b><span className="t-caption c-tertiary">/ {b.entitlement}</span>
          </div>
        )) : (
          <table className="table">
            <thead><tr><th>Employee</th><th>Office type</th><th className="num">Entitlement</th><th className="num">Used</th><th className="num">Left</th><th style={{ width: 160 }} /></tr></thead>
            <tbody>{rows.map(({ e, b }) => (
              <tr key={e.id} className="clickable" onClick={() => nav(`/admin/employees/${e.id}/vacation`)}>
                <td><span className="row"><Avatar text={initials(e)} size={28} /><span className="t-small-m">{fullName(e)}</span></span></td>
                <td><Badge tone="brand">{e.officeType}</Badge></td>
                <td className="num t-mono">{b.entitlement}</td><td className="num t-mono">{b.used}</td>
                <td className="num"><b className={b.left < 5 ? 'c-accent' : ''}>{b.left}</b></td>
                <td><div className="bar"><span style={{ width: `${Math.min(100, (b.used / b.entitlement) * 100)}%` }} /></div></td>
              </tr>))}</tbody>
          </table>
        )}
        {!rows.length && <Empty icon="person_search" title="Nobody matches the filters" />}
      </section>
    </>
  )
}

function HolidayDialog({ onClose }: { onClose: () => void }) {
  const [country, setCountry] = useState<keyof typeof holidays>('Germany')
  const list = holidays[country].filter(h => h.date.startsWith(today().slice(0, 4)) || h.date.startsWith(String(Number(today().slice(0, 4)) + 1)))
  return (
    <Dialog title="Holiday calendars" subtitle="Public holidays are taken from the employee’s country and excluded from working days." onClose={onClose} width={520} footer={<Button onClick={onClose}>Close</Button>}>
      <Segment block items={(Object.keys(holidays) as (keyof typeof holidays)[]).map(c => ({ value: c, label: c }))} value={country} onChange={setCountry} />
      <div className="card" style={{ maxHeight: 360, overflow: 'auto' }}>
        {list.map(h => <div key={h.date} className="list-row"><span className="t-mono c-secondary" style={{ width: 96 }}>{h.date.split('-').reverse().join('.')}</span><span className="t-small grow">{h.name}</span>{h.date < today() && <span className="t-caption c-tertiary">passed</span>}</div>)}
      </div>
    </Dialog>
  )
}
