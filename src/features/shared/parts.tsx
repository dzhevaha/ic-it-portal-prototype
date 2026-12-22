/** Composite components used on several screens (Figma: Content & widgets). */
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import type { EmployeeDocument, LeaveRequest, Post } from '../../types'
import { balance, countDays, fullName, initials, leaveIcon, statusLabel, statusTone, thisYear } from '../../lib/selectors'
import { ago, dmy, range, today } from '../../lib/date'
import { PreviewDialog } from './preview'
import { Avatar, Badge, Button, Icon, IconButton, Photo } from '../../components/ui/basics'
import { MoreMenu, type MenuItemDef } from '../../components/ui/navigation'
import { useSession } from '../../lib/session'

export function PageHeader({ title, subtitle, back, actions, children }: { title: ReactNode; subtitle?: ReactNode; back?: { to: string; label: string }; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="col" style={{ gap: 10 }}>
      {back && <Link to={back.to} className="crumbs"><Icon name="chevron_left" />{back.label}</Link>}
      <div className="page-head">
        <div className="titles col gap-4"><h1 className="t-display">{title}</h1>{subtitle && <p className="t-small c-secondary">{subtitle}</p>}</div>
        {actions && <div className="row wrap">{actions}</div>}
      </div>
      {children}
    </div>
  )
}

export function Stat({ label, value, sub, icon, warn, onClick }: { label: string; value: ReactNode; sub: ReactNode; icon: string; warn?: boolean; onClick?: () => void }) {
  return (
    <div className={`card stat ${warn ? 'warn' : ''}`} onClick={onClick} style={{ cursor: onClick ? 'pointer' : undefined }}>
      <div className="row between"><span className="t-label c-tertiary">{label}</span><Icon name={icon} size={18} /></div>
      <span className="t-number">{value}</span><span className="t-caption c-secondary">{sub}</span>
    </div>
  )
}

/** Vacation widgets for one year — the same four cards in the employee's Vacation page and on the employee page in admin. */
export function VacationStats({ employeeId, year = thisYear() }: { employeeId: string; year?: string }) {
  const { state } = usePortal()
  const e = state.employees.find(x => x.id === employeeId)!
  const b = balance(e, state.leaveRequests, year)
  return (
    <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
      <Stat label={`Paid vacation ${year}`} value={b.left} sub={year < thisYear() ? `days not used of ${b.entitlement}` : `days left of ${b.entitlement}`} icon="flight" />
      <Stat label="Used" value={b.used} sub="paid vacation days" icon="event_available" />
      <Stat label="Sick leave" value={countDays(state.leaveRequests, e.id, 'Sick leave', year)} sub={`days in ${year}`} icon="medical_services" />
      <Stat label="Unpaid leave" value={countDays(state.leaveRequests, e.id, 'Unpaid leave', year)} sub={`days in ${year}`} icon="event_busy" />
    </div>
  )
}

/** ‹ 2026 › — same control as the month switcher of the team calendar. */
export function YearSwitch({ value, first, last, onChange }: { value: string; first: string; last: string; onChange: (year: string) => void }) {
  return (
    <div className="row" role="group" aria-label="Year">
      <IconButton icon="chevron_left" label="Previous year" disabled={value <= first} onClick={() => onChange(String(Number(value) - 1))} />
      <b className="t-body-m" aria-live="polite" style={{ minWidth: 56, textAlign: 'center' }}>{value}</b>
      <IconButton icon="chevron_right" label="Next year" disabled={value >= last} onClick={() => onChange(String(Number(value) + 1))} />
      {value !== thisYear() && <Button size="s" onClick={() => onChange(thisYear())}>Current year</Button>}
    </div>
  )
}

export function PersonRow({ employeeId, meta, trailing, onClick }: { employeeId: string; meta?: ReactNode; trailing?: ReactNode; onClick?: () => void }) {
  const { state } = usePortal()
  const e = state.employees.find(x => x.id === employeeId)
  if (!e) return null
  return (
    <div className={`list-row ${onClick ? 'clickable' : ''}`} onClick={onClick} style={{ borderTop: 0, padding: '8px 16px' }}>
      <Avatar text={initials(e)} />
      <div className="grow col" style={{ gap: 0 }}><span className="t-small-m truncate">{fullName(e)}</span><span className="t-caption c-secondary truncate">{meta ?? `${e.position} · ${e.city}`}</span></div>
      {trailing}
    </div>
  )
}

export function LeaveRow({ r, who, actions, menu, highlight, onClick }: { r: LeaveRequest; who?: boolean; actions?: ReactNode; menu?: (MenuItemDef | '-')[]; highlight?: boolean; onClick?: () => void }) {
  const { state } = usePortal()
  const e = state.employees.find(x => x.id === r.employeeId)!
  // Service message only — the employee's note is shown under the dates, never in place of the status.
  const statusText = r.status === 'pending' ? 'Waiting for approval' : ''
  return (
    <div className={`list-row ${actions ? 'wraps' : ''} ${onClick ? 'clickable' : ''}`} style={{ background: highlight ? 'var(--color-bg-brand-subtle)' : undefined }} onClick={onClick}>
      <div className="file-tile brand"><Icon name={leaveIcon(r.type)} /></div>
      <div className="grow col" style={{ gap: 2, minWidth: 0 }}>
        <span className="t-small-m">{who ? `${fullName(e)} · ${r.type}` : r.type}</span>
        <span className="t-caption c-secondary">{range(r.from, r.to)} · {r.days} {r.type === 'Sick leave' ? 'day' : 'working day'}{r.days === 1 ? '' : 's'}{who && r.status === 'pending' ? ` · requested ${ago(r.createdAt)}` : ''}</span>
        {r.note && <span className="t-caption c-tertiary truncate">“{r.note}”</span>}
      </div>
      {!who && <span className="t-caption c-secondary hide-mobile">{statusText}</span>}
      <Badge tone={statusTone(r.status)} dot>{statusLabel(r.status)}</Badge>
      {actions && <div className="row-below">{actions}</div>}
      {menu && <MoreMenu items={menu} />}
    </div>
  )
}

/** One document of an employee with the actions available to the viewer. */
export function DocumentRow({ d, viewer, onUpload, onReplace, onDelete, onApprove, onReject, onRequest }: {
  d: EmployeeDocument; viewer: 'hr' | 'employee'
  onUpload?: () => void; onReplace?: () => void; onDelete?: () => void; onApprove?: () => void; onReject?: () => void; onRequest?: () => void
}) {
  const [preview, setPreview] = useState(false)
  const hasFile = d.status !== 'missing' && !!d.fileName
  const tile = d.status === 'missing' ? 'accent' : d.status === 'rejected' ? 'danger' : ''
  const meta = d.status === 'missing' ? (d.dueDate ? `Requested · due ${dmy(d.dueDate)}` : d.comment ?? 'Required')
    : d.status === 'rejected' ? `Rejected${d.dueDate ? ` · upload a new file by ${dmy(d.dueDate)}` : ''}`
    : d.status === 'review' ? `To review · uploaded ${d.uploadedAt ? ago(d.uploadedAt) : ''}${viewer === 'employee' ? ' · HR will check it' : ''}`
    : [d.fileName?.split('.').pop()?.toUpperCase(), d.sizeKb ? `${d.sizeKb} KB` : '', d.uploadedAt ? dmy(d.uploadedAt.slice(0, 10)) : '', d.uploadedBy === 'hr' ? 'by HR' : '', d.validUntil ? `valid until ${dmy(d.validUntil)}` : ''].filter(Boolean).join(' · ')
  const canDelete = viewer === 'hr' ? true : d.uploadedBy === 'employee' && d.status !== 'missing'
  const toReview = d.status === 'review' && viewer === 'hr'
  return (
    <div className={`list-row ${toReview ? 'wraps' : ''}`}>
      <div className={`file-tile ${tile}`}><Icon name="description" /></div>
      <div className="grow col" style={{ gap: 2, minWidth: 0, cursor: hasFile ? 'pointer' : undefined }} onClick={hasFile ? () => setPreview(true) : undefined}><span className="t-small-m truncate">{d.name}</span><span className="t-caption c-secondary truncate">{meta}</span></div>
      {d.category === 'required' && <span className="hide-mobile"><Badge tone={statusTone(d.status === 'approved' ? 'approved' : d.status)} dot>{d.status === 'approved' ? 'Uploaded' : statusLabel(d.status)}</Badge></span>}
      {d.status === 'missing' && viewer === 'hr' && <Button size="s" variant="primary" icon="send" onClick={onRequest}>Request</Button>}
      {(d.status === 'missing' || d.status === 'rejected') && viewer === 'employee' && <Button size="s" variant="primary" icon="upload" onClick={onUpload}>{d.status === 'rejected' ? 'Upload again' : 'Upload'}</Button>}
      {d.status === 'rejected' && viewer === 'hr' && <Button size="s" icon="send" onClick={onRequest}>Remind</Button>}
      {toReview && <div className="row row-below"><Button size="s" variant="primary" icon="check" onClick={onApprove}>Approve</Button><Button size="s" icon="close" onClick={onReject}>Reject</Button></div>}
      {hasFile && <Button size="s" icon="visibility" aria-label={`Preview ${d.name}`} onClick={() => setPreview(true)}><span className="hide-mobile">Preview</span></Button>}
      {d.status === 'approved' && d.category === 'required' && <IconButton icon="autorenew" label="Replace file" onClick={onReplace} />}
      {canDelete && d.status !== 'missing' && onDelete && <IconButton icon="delete" label="Delete" danger onClick={onDelete} />}
      {preview && <PreviewDialog doc={d} onClose={() => setPreview(false)} onApprove={viewer === 'hr' ? onApprove : undefined} onReject={viewer === 'hr' ? onReject : undefined} />}
    </div>
  )
}

/** Comment card used for rejected requests / documents / changes. */
export function CommentCard({ title, meta, comment, actions, tone = 'danger' }: { title: string; meta?: string; comment: string; actions?: ReactNode; tone?: 'danger' | 'neutral' }) {
  return (
    <div className="card col" style={{ padding: 16, gap: 12, borderColor: tone === 'danger' ? 'var(--color-border-danger)' : undefined }}>
      <div className="row"><b className="t-h3 grow">{title}</b>{tone === 'danger' && <Badge tone="danger" dot>Rejected</Badge>}</div>
      {meta && <span className="t-caption c-secondary">{meta}</span>}
      <div className="row-top"><span className="file-tile"><Icon name="chat_bubble" /></span><div className={`bubble ${tone === 'danger' ? 'danger' : ''}`}><span className="t-caption c-secondary">Comment</span><span className="t-small">{comment}</span></div></div>
      {actions && <div className="row wrap">{actions}</div>}
    </div>
  )
}

const sourceIcon: Record<string, string> = { LinkedIn: 'work', Facebook: 'thumb_up', Instagram: 'photo_camera', Internal: '' }
export function FeedPost({ p, linkTo, menu }: { p: Post; linkTo: string; menu?: (MenuItemDef | '-')[] }) {
  const { actions } = usePortal()
  const nav = useNavigate()
  const external = p.source !== 'Internal'
  const me = useSession().userId
  const liked = p.likes.includes(me)
  return (
    <article className="card col" style={{ padding: 16, gap: 12 }}>
      <div className="row">
        {external ? <span className="file-tile brand"><Icon name={sourceIcon[p.source]} /></span> : <span className="file-tile"><Icon name="campaign" color="var(--color-icon-accent)" /></span>}
        <div className="grow col" style={{ gap: 0 }}><b className="t-small-m">intercomputer</b><span className="t-caption c-secondary">{external ? p.source : p.type} · {ago(p.publishAt)}</span></div>
        {!external && <Badge tone="brand">{p.type}</Badge>}
        {menu && <MoreMenu icon="more_horiz" items={menu} />}
      </div>
      {!external && <h3 className="t-h2" style={{ cursor: 'pointer' }} onClick={() => nav(linkTo)}>{p.title}</h3>}
      <p className="t-body">{p.body}</p>
      {p.photos[0] && <Photo color={p.photos[0]} height={260} onClick={() => (external ? window.open('https://www.linkedin.com', '_blank') : nav(linkTo))} />}
      <div className="row">
        {external ? <>
          <span className="row t-small c-secondary"><Icon name="favorite" size={18} />{p.externalLikes}</span>
          <span className="row t-small c-secondary"><Icon name="chat_bubble" size={18} />12</span>
          <span className="grow" /><span className="t-caption c-tertiary hide-mobile">Like & comment there</span>
          <Button size="s" icon="open_in_new" onClick={() => window.open('https://www.linkedin.com', '_blank')}>Open on {p.source}</Button>
        </> : <>
          <button className="row link-btn" style={{ color: liked ? 'var(--color-text-accent)' : 'var(--color-text-secondary)' }} onClick={() => actions.toggleLike(p.id, me)}><Icon name={liked ? 'favorite' : 'favorite_border'} size={18} color={liked ? 'var(--color-icon-accent)' : undefined} />{p.likes.length}</button>
          <button className="row link-btn" style={{ color: 'var(--color-text-secondary)' }} onClick={() => nav(linkTo)}><Icon name="chat_bubble" size={18} />{p.comments.length} comments</button>
          <span className="grow" /><Button size="s" variant="ghost" icon="chevron_right" onClick={() => nav(linkTo)}>Open post</Button>
        </>}
      </div>
    </article>
  )
}
