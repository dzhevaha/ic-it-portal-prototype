/** Employee: dashboard, news list, post with comments and photo viewer. */
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import { CURRENT_EMPLOYEE_ID } from '../../data/seed'
import { absenceOn, balance, completeness, fullName, initials, leaveIcon } from '../../lib/selectors'
import { ago, dmy, longDay, range, today } from '../../lib/date'
import { Alert, Avatar, Badge, Button, Card, Empty, Icon, IconButton, Photo } from '../../components/ui/basics'
import { SearchInput } from '../../components/ui/forms'
import { FilterChip, Segment } from '../../components/ui/navigation'
import { Dialog } from '../../components/ui/overlays'
import { NewLeaveDialog } from '../shared/dialogs'
import { FeedPost, PageHeader, PersonRow } from '../shared/parts'
import { BirthdaysDialog, upcomingCelebrations } from '../admin/Dashboard'

const ME = CURRENT_EMPLOYEE_ID

export function MeDashboard() {
  const { state } = usePortal()
  const nav = useNavigate()
  const me = state.employees.find(e => e.id === ME)!
  const c = completeness(me, state.documents, state.documentRules[me.officeType])
  const b = balance(me, state.leaveRequests, state.vacationPolicies.find(p => p.officeType === me.officeType))
  const [leave, setLeave] = useState(false)
  const [out, setOut] = useState(false)
  const [bdays, setBdays] = useState(false)
  const next = state.leaveRequests.filter(r => r.employeeId === ME && r.to >= today() && (r.status === 'approved' || r.status === 'pending')).sort((a, b2) => a.from.localeCompare(b2.from))[0]
  const declined = state.leaveRequests.find(r => r.employeeId === ME && r.status === 'declined' && r.from >= today())
  const outToday = state.employees.filter(e => e.status === 'active' && absenceOn(state.leaveRequests, e.id, today()))
  const feed = state.posts.filter(p => (p.status === 'Published' || p.status === 'Synced') && (p.audience === 'Everyone' || p.audience === me.officeType)).sort((a, b2) => Number(!!b2.pinned) - Number(!!a.pinned) || b2.publishAt.localeCompare(a.publishAt)).slice(0, 4)
  const cel = upcomingCelebrations(state.employees)
  return (
    <div className="page">
      <div className="page-head">
        <div className="titles col gap-4"><span className="t-label c-tertiary">{longDay(today())}</span><h1 className="t-display">Hi, {me.firstName}</h1></div>
        <div className="row hide-mobile"><Button variant="primary" icon="flight" onClick={() => setLeave(true)}>Request vacation</Button></div>
      </div>
      {c.missing > 0 && <Alert title={`Your profile is ${c.percent}% complete`} action={<Button size="s" variant="primary" onClick={() => nav(c.docs.length && !c.fields.length ? '/me/documents' : '/me/profile')}>Complete</Button>}>
        HR needs: {[...c.fields, ...c.docs.map(d => d.name)].join(', ')}.</Alert>}
      {declined && <Alert tone="danger" title={`Your ${declined.type.toLowerCase()} ${range(declined.from, declined.to, false)} was declined`} action={<Button size="s" onClick={() => nav(`/me/vacation?r=${declined.id}`)}>See reason</Button>}>{declined.decisionComment}</Alert>}
      <div className="columns">
        <div className="stack">
          <h2 className="t-h2">News</h2>
          {feed.map(p => <FeedPost key={p.id} p={p} linkTo={`/me/news/${p.id}`} />)}
          <button className="link-btn" onClick={() => nav('/me/news')}>All news →</button>
        </div>
        <div className="stack">
          <Card title={<span className="row"><Icon name="flight" />My vacation</span>} action={<button className="link-btn" onClick={() => nav('/me/vacation')}>Open</button>} pad>
            <div className="row" style={{ alignItems: 'baseline', gap: 6 }}><span className="t-number">{b.left}</span><span className="t-small c-secondary">of {b.entitlement} days left{b.planned ? ` · ${b.planned} pending` : ''}</span></div>
            <div className="bar" style={{ margin: '10px 0' }}><span style={{ width: `${((b.used + b.planned) / b.entitlement) * 100}%` }} /></div>
            {next && <div className="row t-small" style={{ marginBottom: 12 }}><Icon name={leaveIcon(next.type)} size={18} color="var(--color-icon-brand)" /><span className="grow">{next.type} · {range(next.from, next.to, false)}</span><Badge tone={next.status === 'approved' ? 'success' : 'warning'} dot>{next.status === 'approved' ? 'Approved' : 'Pending'}</Badge></div>}
            <Button block icon="add" onClick={() => setLeave(true)}>Request vacation</Button>
          </Card>
          <Card title={<span className="row"><Icon name="event_busy" />Who’s out today</span>} action={<button className="link-btn" onClick={() => setOut(true)}>{outToday.length}</button>}>
            <div style={{ paddingBottom: 8 }}>{outToday.slice(0, 3).map(e => { const r = absenceOn(state.leaveRequests, e.id, today())!; return <PersonRow key={e.id} employeeId={e.id} meta={`${r.type} · until ${dmy(r.to)}`} trailing={<Icon name={leaveIcon(r.type)} color="var(--color-icon-tertiary)" />} /> })}
              {!outToday.length && <div className="t-small c-tertiary" style={{ padding: '0 16px 8px' }}>Everyone is in</div>}</div>
          </Card>
          <Card title={<span className="row"><Icon name="cake" />Birthdays</span>} action={<button className="link-btn" onClick={() => setBdays(true)}>See all</button>}>
            <div style={{ paddingBottom: 8 }}>{cel.slice(0, 3).map(x => <PersonRow key={x.id + x.kind} employeeId={x.id} meta={x.label} trailing={x.date === today() ? <Badge tone="accent">Today</Badge> : <span className="t-mono c-secondary">{range(x.date, x.date, false)}</span>} />)}</div>
          </Card>
        </div>
      </div>
      {leave && <NewLeaveDialog employeeId={ME} onClose={() => setLeave(false)} />}
      {bdays && <BirthdaysDialog onClose={() => setBdays(false)} />}
      {out && <Dialog title="Who’s out today" subtitle={longDay(today())} onClose={() => setOut(false)} width={480} footer={<Button onClick={() => setOut(false)}>Close</Button>}>
        <div className="card" style={{ padding: '6px 0' }}>{outToday.map(e => { const r = absenceOn(state.leaveRequests, e.id, today())!; return <PersonRow key={e.id} employeeId={e.id} meta={`${r.type} · back ${dmy(r.to)}`} trailing={<Icon name={leaveIcon(r.type)} color="var(--color-icon-brand)" />} /> })}</div>
      </Dialog>}
    </div>
  )
}

export function MeNews() {
  const { state } = usePortal()
  const me = state.employees.find(e => e.id === ME)!
  const [year, setYear] = useState('all')
  const [types, setTypes] = useState<string[]>([])
  const [q, setQ] = useState('')
  const all = state.posts.filter(p => (p.status === 'Published' || p.status === 'Synced') && (p.audience === 'Everyone' || p.audience === me.officeType))
  const years = [...new Set(all.map(p => p.publishAt.slice(0, 4)))].sort().reverse()
  const list = all.filter(p => (year === 'all' || p.publishAt.startsWith(year)) && (!types.length || types.includes(p.type)) && (!q || (p.title + p.body).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.publishAt.localeCompare(a.publishAt))
  return (
    <div className="page" style={{ maxWidth: 820 }}>
      <PageHeader title="News" subtitle="Company news, events and posts from our social pages" />
      <div className="row wrap between">
        <div className="row wrap"><div style={{ width: 240 }}><SearchInput value={q} onChange={setQ} placeholder="Search news" /></div>
          <FilterChip label="Type" multi options={['Company news', 'Event', 'Announcement', 'Social'].map(t => ({ value: t, label: t }))} value={types} onChange={setTypes} /></div>
        <Segment items={[{ value: 'all', label: 'All' }, ...years.map(y => ({ value: y, label: y }))]} value={year} onChange={setYear} />
      </div>
      {list.map(p => <FeedPost key={p.id} p={p} linkTo={`/me/news/${p.id}`} />)}
      {!list.length && <Empty icon="article" title="No news for these filters" />}
    </div>
  )
}

export function MePost() {
  const { id } = useParams()
  const { state, actions } = usePortal()
  const nav = useNavigate()
  const [text, setText] = useState('')
  const [viewer, setViewer] = useState<number | null>(null)
  const p = state.posts.find(x => x.id === id)
  if (!p) return <Navigate to="/me/news" replace />
  const liked = p.likes.includes(ME)
  const author = state.employees.find(e => e.id === p.authorId)
  return (
    <div className="page" style={{ maxWidth: 820 }}>
      <button className="crumbs link-btn" onClick={() => nav(-1)}><Icon name="chevron_left" />News</button>
      <article className="card col" style={{ padding: 20, gap: 14 }}>
        <div className="row"><Badge tone="brand">{p.type}</Badge><span className="t-caption c-secondary">{dmy(p.publishAt.slice(0, 10))}{author ? ` · ${fullName(author)}` : ''}</span></div>
        <h1 className="t-h1">{p.title}</h1>
        <p className="t-body">{p.body}</p>
        {p.photos.length > 0 && <div className="photo-grid">{p.photos.slice(0, 6).map((c, i) => <Photo key={i} color={c} height={i === 0 ? 320 : 150} count={i === 5 && p.photos.length > 6 ? p.photos.length : undefined} onClick={() => setViewer(i)} />)}</div>}
        <div className="row">
          <Button variant={liked ? 'accent' : 'secondary'} icon={liked ? 'favorite' : 'favorite_border'} onClick={() => actions.toggleLike(p.id, ME)}>{p.likes.length}</Button>
          <span className="t-small c-secondary row"><Icon name="chat_bubble" size={18} />{p.comments.length} comments</span>
        </div>
      </article>
      <section className="card col" style={{ padding: 16, gap: 14 }}>
        <h3 className="t-h3">Comments</h3>
        {p.comments.map(c => { const a = state.employees.find(e => e.id === c.authorId); return (
          <div key={c.id} className="row-top"><Avatar text={initials(a)} /><div className="bubble"><span className="t-caption c-secondary">{fullName(a)} · {ago(c.createdAt)}</span><span className="t-small">{c.text}</span></div></div>) })}
        {!p.comments.length && <span className="t-small c-tertiary">Be the first to comment.</span>}
        <form className="row" onSubmit={ev => { ev.preventDefault(); if (text.trim()) { actions.addComment(p.id, ME, text.trim()); setText('') } }}>
          <Avatar text="VD" /><input className="control grow" value={text} onChange={ev => setText(ev.target.value)} placeholder="Write a comment…" />
          <IconButton icon="send" label="Send comment" type="submit" disabled={!text.trim()} />
        </form>
      </section>
      {viewer !== null && <PhotoViewer photos={p.photos} index={viewer} onIndex={setViewer} onClose={() => setViewer(null)} />}
    </div>
  )
}

function PhotoViewer({ photos, index, onIndex, onClose }: { photos: string[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  return (
    <Dialog title={`Photo ${index + 1} of ${photos.length}`} onClose={onClose} width={900}>
      <div style={{ position: 'relative' }}>
        <Photo color={photos[index]} height={480} />
        <IconButton icon="chevron_left" label="Previous photo" className="viewer-nav left" disabled={index === 0} onClick={() => onIndex(index - 1)} />
        <IconButton icon="chevron_right" label="Next photo" className="viewer-nav right" disabled={index === photos.length - 1} onClick={() => onIndex(index + 1)} />
      </div>
      <div className="row" style={{ overflowX: 'auto', gap: 6 }}>{photos.map((c, i) => <div key={i} style={{ width: 64, flex: 'none', outline: i === index ? '2px solid var(--color-border-brand)' : undefined, borderRadius: 6 }}><Photo color={c} height={44} onClick={() => onIndex(i)} /></div>)}</div>
    </Dialog>
  )
}
