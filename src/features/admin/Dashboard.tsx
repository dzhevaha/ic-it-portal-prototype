import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import { useCounters, useSession } from '../../lib/session'
import { absenceOn, canOpen, completeness } from '../../lib/selectors'
import { diffDays, longDay, range, today } from '../../lib/date'
import { Badge, Button, Card, Icon } from '../../components/ui/basics'
import { Tabs } from '../../components/ui/navigation'
import { Dialog } from '../../components/ui/overlays'
import { FeedPost, PersonRow, Stat } from '../shared/parts'
import { InboxList, type InboxFilter } from './Inbox'

export function upcomingCelebrations(employees: ReturnType<typeof usePortal>['state']['employees'], days = 30) {
  const t = today()
  return employees.filter(e => e.status === 'active').flatMap(e => {
    const out: { id: string; date: string; label: string; kind: 'birthday' | 'anniversary' }[] = []
    for (const [src, kind] of [[e.birthday, 'birthday'], [e.workFrom, 'anniversary']] as const) {
      let d = `${t.slice(0, 4)}${src.slice(4)}`
      if (d < t) d = `${Number(t.slice(0, 4)) + 1}${src.slice(4)}`
      const years = Number(d.slice(0, 4)) - Number(src.slice(0, 4))
      if (diffDays(t, d) <= days && (kind === 'birthday' || years > 0)) out.push({ id: e.id, date: d, kind, label: kind === 'birthday' ? 'Birthday' : `${years} year${years > 1 ? 's' : ''} at IC-IT` })
    }
    return out
  }).sort((a, b) => a.date.localeCompare(b.date))
}

export function AdminDashboard() {
  const { state } = usePortal()
  const nav = useNavigate()
  const c = useCounters()
  const { user, role, sees } = useSession()
  const [tab, setTab] = useState<InboxFilter>('all')
  const [allBirthdays, setAllBirthdays] = useState(false)
  const active = state.employees.filter(e => e.status === 'active')
  const out = active.map(e => ({ e, r: absenceOn(state.leaveRequests, e.id, today()) })).filter(x => x.r)
  const incomplete = active.filter(e => completeness(e, state.documents, state.documentRules[e.officeType]).missing > 0)
  const expiring = state.documents.filter(d => d.validUntil && diffDays(today(), d.validUntil) <= 60 && diffDays(today(), d.validUntil) >= 0)
  const celebrations = upcomingCelebrations(state.employees)
  const feed = state.posts.filter(p => ['Published', 'Synced'].includes(p.status)).sort((a, b) => b.publishAt.localeCompare(a.publishAt))[0]
  const counts = { approvals: c.approvals, missing: sees.employees ? incomplete.length : 0, expiring: sees.employees ? expiring.length : 0 }
  return (
    <div className="page">
      <div className="page-head">
        <div className="titles col gap-4"><span className="t-label c-tertiary">{longDay(today())}</span><h1 className="t-display">Good morning, {user.firstName}</h1></div>
        <div className="row hide-mobile">{canOpen(role, '/admin/news') && <Button icon="campaign" onClick={() => nav('/admin/news?new=1')}>New post</Button>}{sees.employees && <Button variant="primary" icon="person_add" onClick={() => nav('/admin/employees/new')}>Add employee</Button>}</div>
      </div>
      <div className="stats">
        <Stat label="Employees" value={active.length} sub={`${active.filter(e => e.officeType === 'Internal').length} internal · ${active.filter(e => e.officeType === 'External').length} external`} icon="group" onClick={() => nav('/admin/employees')} />
        <Stat label="Out today" value={out.length} sub={`${out.filter(x => x.r!.type === 'Paid vacation').length} vacation · ${out.filter(x => x.r!.type === 'Sick leave').length} sick`} icon="flight" onClick={() => nav('/admin/vacation')} />
        <Stat label="Pending requests" value={c.pendingLeave} sub="vacation requests" icon="inbox" onClick={() => nav('/admin/vacation/requests')} />
        {sees.employees && <Stat label="Incomplete profiles" value={incomplete.length} sub={`${state.documents.filter(d => d.status === 'missing').length} missing documents`} icon="error" warn onClick={() => nav('/admin/employees?incomplete=1')} />}
        {sees.employees && <Stat label="Expiring documents" value={expiring.length} sub="in the next 60 days" icon="badge" onClick={() => nav('/admin/inbox?f=expiring')} />}
      </div>
      <div className="columns">
        <div className="stack">
          <section className="card">
            <div className="card-head" style={{ paddingBottom: 0 }}><h3 className="t-h3">Needs attention</h3></div>
            <div style={{ padding: '0 16px' }}><Tabs value={tab} onChange={setTab} items={[{ value: 'all', label: 'All', count: counts.approvals + counts.missing + counts.expiring }, { value: 'approvals', label: 'Approvals', count: counts.approvals }, { value: 'missing', label: 'Missing data', count: counts.missing }, { value: 'expiring', label: 'Expiring', count: counts.expiring }]} /></div>
            <InboxList filter={tab} limit={6} />
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--color-border-default)' }}><button className="link-btn" onClick={() => nav('/admin/inbox')}>Open inbox →</button></div>
          </section>
          <div className="row between"><h2 className="t-h2">Latest in the feed</h2><button className="link-btn" onClick={() => nav('/admin/news')}>Manage posts →</button></div>
          {feed && <FeedPost p={feed} linkTo="/admin/news" menu={[{ label: 'Manage posts', icon: 'article', onClick: () => nav('/admin/news') }, { label: 'Copy link', icon: 'link', onClick: () => navigator.clipboard?.writeText(location.href) }]} />}
        </div>
        <div className="stack">
          <Card title={<span className="row"><Icon name="flight" />Who’s out today</span>} action={<button className="link-btn" onClick={() => nav('/admin/vacation')}>Calendar</button>}>
            <div style={{ paddingBottom: 8 }}>
              {out.map(({ e, r }) => <PersonRow key={e.id} employeeId={e.id} onClick={() => nav(`/admin/employees/${e.id}/vacation`)} trailing={<Badge tone={r!.type === 'Sick leave' ? 'danger' : 'brand'}>{r!.type === 'Paid vacation' ? `until ${range(r!.to, r!.to, false)}` : r!.type}</Badge>} />)}
              {!out.length && <div className="t-small c-tertiary" style={{ padding: '0 16px 8px' }}>Everyone is in</div>}
            </div>
          </Card>
          <Card title={<span className="row"><Icon name="cake" />Birthdays & anniversaries</span>} action={<button className="link-btn" onClick={() => setAllBirthdays(true)}>See all</button>}>
            <div style={{ paddingBottom: 8 }}>
              {celebrations.slice(0, 3).map(x => <PersonRow key={x.id + x.kind} employeeId={x.id} meta={x.label} trailing={x.date === today() ? <Badge tone="accent">Today 🎂</Badge> : <span className="t-mono c-secondary">{range(x.date, x.date, false)}</span>} />)}
            </div>
          </Card>
        </div>
      </div>
      {allBirthdays && <BirthdaysDialog onClose={() => setAllBirthdays(false)} />}
    </div>
  )
}

export function BirthdaysDialog({ onClose }: { onClose: () => void }) {
  const { state } = usePortal()
  const list = upcomingCelebrations(state.employees, 45)
  return (
    <Dialog title="Birthdays & anniversaries" subtitle="Next 45 days · visible to everyone" onClose={onClose} width={480} footer={<Button onClick={onClose}>Close</Button>}>
      <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
        {list.map(x => <PersonRow key={x.id + x.kind} employeeId={x.id} meta={x.label} trailing={x.date === today() ? <Badge tone="accent">Today</Badge> : <Badge tone={x.kind === 'anniversary' ? 'brand' : 'neutral'}>{range(x.date, x.date, false)}</Badge>} />)}
      </div>
    </Dialog>
  )
}
