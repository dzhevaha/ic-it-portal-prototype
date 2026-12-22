/** HR inbox: everything that needs an action — approvals, reviews, missing data, expiring documents. */
import { useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import { completeness, fullName, leaveIcon } from '../../lib/selectors'
import { ago, diffDays, dmy, range, today } from '../../lib/date'
import { Badge, Button, Empty, Icon } from '../../components/ui/basics'
import { Tabs } from '../../components/ui/navigation'
import { RejectDocumentDialog, ReminderDialog, ReviewLeaveDrawer } from '../shared/dialogs'
import { PageHeader } from '../shared/parts'
import { PreviewDialog } from '../shared/preview'
import { useSession } from '../../lib/session'

export type InboxFilter = 'all' | 'approvals' | 'missing' | 'expiring' | 'done'

interface Item { key: string; group: string; icon: string; tone: 'brand' | 'accent' | 'danger'; title: string; meta: string; actions: ReactNode; onOpen: () => void }

function useInboxItems() {
  const { state, actions } = usePortal()
  const { canApprove, sees } = useSession()
  const nav = useNavigate()
  const [review, setReview] = useState<string | null>(null)
  const [remind, setRemind] = useState<string[] | null>(null)
  const [doc, setDoc] = useState<string | null>(null)
  const [reject, setReject] = useState<string | null>(null)
  const byId = (id: string | null) => state.documents.find(d => d.id === id)
  const viewed = byId(doc), rejected = byId(reject)
  const items: Item[] = []
  // Only the sections of the role; the approver also gets the requests to approve.
  const seesChanges = sees.employees || canApprove, seesLeave = sees.vacation || canApprove
  // Profile changes & documents to review
  const changeOwners = !seesChanges ? [] : [...new Set(state.profileChanges.filter(c => c.status === 'pending').map(c => c.employeeId))]
  for (const id of changeOwners) {
    const e = state.employees.find(x => x.id === id)!; const list = state.profileChanges.filter(c => c.employeeId === id && c.status === 'pending')
    items.push({ key: 'pc' + id, group: 'reviews', icon: 'edit', tone: 'brand', title: `${fullName(e)} requested profile changes`, meta: `${list.map(c => c.label).join(', ')} · ${ago(list[0].createdAt)}`,
      actions: canApprove ? <><Button size="s" onClick={() => nav(`/admin/employees/${id}`)}>Review</Button><Button size="s" variant="primary" onClick={() => actions.decideProfileChanges(list.map(c => c.id), 'approved')}>Approve</Button></> : <span className="t-caption c-secondary" style={{ whiteSpace: 'nowrap' }}>Waiting for approval</span>, onOpen: () => nav(`/admin/employees/${id}`) })
  }
  for (const d of state.documents.filter(x => sees.employees && x.status === 'review')) {
    const e = state.employees.find(x => x.id === d.employeeId)!
    items.push({ key: 'dr' + d.id, group: 'reviews', icon: 'description', tone: 'brand', title: `${fullName(e)} uploaded ${d.name}`, meta: `${d.fileName} · ${d.sizeKb} KB · ${ago(d.uploadedAt!)}`,
      actions: <><Button size="s" icon="visibility" onClick={() => setDoc(d.id)}>Preview</Button><Button size="s" variant="primary" onClick={() => actions.decideDocument(d.id, 'approved')}>Approve</Button></>, onOpen: () => setDoc(d.id) })
  }
  for (const r of state.leaveRequests.filter(x => seesLeave && x.status === 'pending')) {
    const e = state.employees.find(x => x.id === r.employeeId)!
    items.push({ key: 'lr' + r.id, group: 'approvals', icon: leaveIcon(r.type), tone: 'brand', title: `${fullName(e)} requests ${r.type}`, meta: `${range(r.from, r.to, false)} · ${r.days} day${r.days === 1 ? '' : 's'}`,
      actions: canApprove ? <><Button size="s" onClick={() => setReview(r.id)}>Decline</Button><Button size="s" variant="primary" onClick={() => actions.decideLeave(r.id, 'approved')}>Approve</Button></> : <span className="t-caption c-secondary" style={{ whiteSpace: 'nowrap' }}>Waiting for approval</span>, onOpen: () => setReview(r.id) })
  }
  for (const e of state.employees.filter(x => sees.employees && x.status === 'active')) {
    const c = completeness(e, state.documents, state.documentRules[e.officeType])
    if (!c.missing) continue
    const parts = [c.fields.length ? `${c.fields.length} field${c.fields.length > 1 ? 's' : ''}` : '', c.docs.length ? `${c.docs.length} document${c.docs.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ')
    items.push({ key: 'md' + e.id, group: 'missing', icon: 'error', tone: 'accent', title: `${fullName(e)} — ${parts} missing`, meta: [...c.fields, ...c.docs.map(d => d.name)].join(', '),
      actions: <><Button size="s" onClick={() => nav(`/admin/employees/${e.id}`)}>Open profile</Button><Button size="s" variant="primary" onClick={() => setRemind([e.id])}>Send reminder</Button></>, onOpen: () => nav(`/admin/employees/${e.id}`) })
  }
  for (const d of state.documents.filter(x => sees.employees && x.validUntil && diffDays(today(), x.validUntil) <= 60 && diffDays(today(), x.validUntil) >= 0)) {
    const e = state.employees.find(x => x.id === d.employeeId)!
    items.push({ key: 'ex' + d.id, group: 'expiring', icon: 'badge', tone: 'danger', title: `${fullName(e)} — ${d.name.toLowerCase()} expires in ${diffDays(today(), d.validUntil!)} days`, meta: `Expiry ${dmy(d.validUntil)}`,
      actions: <Button size="s" onClick={() => nav(`/admin/employees/${e.id}/documents`)}>Open profile</Button>, onOpen: () => nav(`/admin/employees/${e.id}/documents`) })
  }
  const modals = <>{review && <ReviewLeaveDrawer requestId={review} onClose={() => setReview(null)} />}{remind && <ReminderDialog employeeIds={remind} onClose={() => setRemind(null)} />}
    {sees.employees && viewed && <PreviewDialog doc={viewed} onClose={() => setDoc(null)} onApprove={() => actions.decideDocument(viewed.id, 'approved')} onReject={() => setReject(viewed.id)} />}{sees.employees && rejected && <RejectDocumentDialog doc={rejected} onClose={() => setReject(null)} />}</>
  return { items, modals, setRemind }
}

function ItemRow({ it }: { it: Item }) {
  return (
    <div className="list-row" style={{ flexWrap: 'wrap' }}>
      <div className={`file-tile ${it.tone}`}><Icon name={it.icon} /></div>
      <div className="grow col" style={{ gap: 2, cursor: 'pointer', minWidth: 180 }} onClick={it.onOpen}><span className="t-small-m">{it.title}</span><span className="t-caption c-secondary truncate">{it.meta}</span></div>
      <div className="row">{it.actions}</div>
    </div>
  )
}

export function InboxList({ filter, limit }: { filter: InboxFilter; limit?: number }) {
  const { items, modals } = useInboxItems()
  const list = items.filter(i => filter === 'all' || (filter === 'approvals' ? ['approvals', 'reviews'].includes(i.group) : i.group === filter)).slice(0, limit)
  return <>{list.map(i => <ItemRow key={i.key} it={i} />)}{!list.length && <Empty icon="task_alt" title="All done" text="Nothing needs your action here." />}{modals}</>
}

function DoneList() {
  const { state } = usePortal()
  const { canApprove, sees } = useSession()
  const decided = [
    ...state.leaveRequests.filter(r => (sees.vacation || canApprove) && r.decidedAt).map(r => ({ at: r.decidedAt!, title: `${fullName(state.employees.find(e => e.id === r.employeeId))} · ${r.type} ${range(r.from, r.to, false)}`, meta: r.decisionComment ? `“${r.decisionComment}”` : '', status: r.status })),
    ...state.profileChanges.filter(c => (sees.employees || canApprove) && c.status !== 'pending').map(c => ({ at: c.createdAt, title: `${fullName(state.employees.find(e => e.id === c.employeeId))} · ${c.label} change`, meta: c.comment ?? '', status: c.status })),
    ...state.documents.filter(d => sees.employees && d.status === 'rejected').map(d => ({ at: d.uploadedAt ?? '', title: `${fullName(state.employees.find(e => e.id === d.employeeId))} · ${d.name}`, meta: d.comment ?? '', status: 'rejected' })),
  ].sort((a, b) => b.at.localeCompare(a.at))
  if (!decided.length) return <Empty icon="history" title="Nothing resolved yet" text="Approved and rejected items appear here for 30 days." />
  return <>{decided.map((d, i) => <div key={i} className="list-row"><div className="grow col" style={{ gap: 2 }}><span className="t-small-m">{d.title}</span><span className="t-caption c-secondary">{d.meta}</span></div><Badge tone={d.status === 'approved' ? 'success' : 'danger'}>{d.status === 'approved' ? 'Approved' : d.status === 'declined' ? 'Declined' : 'Rejected'}</Badge></div>)}</>
}

export function AdminInbox() {
  const [params, setParams] = useSearchParams()
  const filter = (params.get('f') as InboxFilter) ?? 'all'
  const { items, setRemind, modals } = useInboxItems()
  const n = (g: string[]) => items.filter(i => g.includes(i.group)).length
  const groups: [string, string][] = [['reviews', 'Profile & document reviews'], ['approvals', 'Vacation approvals'], ['missing', 'Missing data'], ['expiring', 'Expiring documents']]
  const missingIds = items.filter(i => i.group === 'missing').map(i => i.key.slice(2))
  return (
    <div className="page">
      <PageHeader title="Inbox" subtitle={filter === 'done' ? 'Resolved requests stay here for 30 days' : `${items.length} items need your action`}
        actions={missingIds.length > 0 && <Button icon="notifications" onClick={() => setRemind(missingIds)}>Remind all incomplete · {missingIds.length}</Button>} />
      <Tabs value={filter} onChange={v => setParams(v === 'all' ? {} : { f: v })} items={[{ value: 'all', label: 'All', count: items.length }, { value: 'approvals', label: 'Approvals', count: n(['approvals', 'reviews']) }, { value: 'missing', label: 'Missing data', count: n(['missing']) }, { value: 'expiring', label: 'Expiring', count: n(['expiring']) }, { value: 'done', label: 'Done' }]} />
      {filter === 'done' ? <section className="card"><DoneList /></section> : groups.filter(([g]) => filter === 'all' || (filter === 'approvals' ? ['approvals', 'reviews'].includes(g) : g === filter)).map(([g, label]) => {
        const list = items.filter(i => i.group === g)
        if (!list.length) return null
        return <section key={g} className="card"><div className="list-row" style={{ background: 'var(--color-bg-subtle)' }}><span className="t-label c-tertiary">{label} · {list.length}</span></div>{list.map(i => <ItemRow key={i.key} it={i} />)}</section>
      })}
      {filter !== 'done' && !items.length && <Empty icon="task_alt" title="Inbox zero" text="Nothing needs your action." />}
      {modals}
    </div>
  )
}
