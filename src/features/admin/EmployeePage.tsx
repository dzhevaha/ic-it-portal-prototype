/** HR view of one employee: Profile · Documents · Vacation · History. */
import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import type { Asset, Employee, EmployeeDocument } from '../../types'
import { completeness, fullName, initials, leaveYears, missingFields, thisYear } from '../../lib/selectors'
import { ago, dmy, tenure, today } from '../../lib/date'
import { Alert, Avatar, Badge, Button, Card, Empty, Icon, IconButton } from '../../components/ui/basics'
import { Checkbox, Radio, SelectField, TextField } from '../../components/ui/forms'
import { MoreMenu, Tabs } from '../../components/ui/navigation'
import { ArchiveDialog, ConfirmDialog, NewLeaveDialog, RejectChangesDialog, RejectDocumentDialog, ReminderDialog, RequestDocumentDialog, ReviewLeaveDrawer, UploadDialog } from '../shared/dialogs'
import { DocumentRow, LeaveRow, VacationStats, YearSwitch } from '../shared/parts'
import { useIsMobile, useSession } from '../../lib/session'
import { AssetDialog, AssetTable } from '../shared/assets'

type Tab = 'profile' | 'documents' | 'vacation' | 'assets' | 'history'

export function EmployeePage() {
  const { id = '', tab = 'profile' } = useParams()
  const { state } = usePortal()
  const nav = useNavigate()
  const e = state.employees.find(x => x.id === id)
  if (!e) return <Navigate to="/admin/employees" replace />
  const c = completeness(e, state.documents, state.documentRules[e.officeType])
  const docsMissing = c.docs.length
  const list = state.employees.filter(x => x.status === e.status)
  const idx = list.findIndex(x => x.id === e.id)
  return (
    <div className="page">
      <div className="row between">
        <button className="crumbs link-btn" onClick={() => nav(e.status === 'archived' ? '/admin/employees/archive' : '/admin/employees')}><Icon name="chevron_left" />{e.status === 'archived' ? 'Archive' : 'Employees'}</button>
        <span className="row t-mono c-tertiary hide-mobile">{idx + 1} of {list.length}
          <IconButton icon="chevron_left" label="Previous" plain disabled={idx <= 0} onClick={() => nav(`/admin/employees/${list[idx - 1].id}/${tab}`)} />
          <IconButton icon="chevron_right" label="Next" plain disabled={idx >= list.length - 1} onClick={() => nav(`/admin/employees/${list[idx + 1].id}/${tab}`)} /></span>
      </div>
      <Header e={e} percent={c.percent} tab={tab as Tab} />
      {e.status === 'archived' && <Alert tone="info" title={`Archived on ${dmy(e.archivedAt)} · ${e.archiveReason}`}>The profile is read-only.</Alert>}
      {c.missing > 0 && e.status === 'active' && <MissingBanner e={e} fields={c.fields} docs={c.docs.map(d => d.name)} />}
      <Tabs value={tab as Tab} onChange={t => nav(`/admin/employees/${e.id}${t === 'profile' ? '' : '/' + t}`)} items={[
        { value: 'profile', label: 'Profile', count: c.fields.length }, { value: 'documents', label: 'Documents', count: docsMissing + state.documents.filter(d => d.employeeId === e.id && d.status === 'review').length },
        { value: 'vacation', label: 'Vacation' }, { value: 'assets', label: 'IT Assets' }, { value: 'history', label: 'History' }]} />
      {tab === 'profile' && <ProfileTab e={e} />}
      {tab === 'documents' && <DocumentsTab e={e} />}
      {tab === 'vacation' && <VacationTab e={e} />}
      {tab === 'assets' && <AssetsTab e={e} />}
      {tab === 'history' && <HistoryTab e={e} />}
    </div>
  )
}

function Header({ e, percent, tab }: { e: Employee; percent: number; tab: Tab }) {
  const { state } = usePortal()
  const mobile = useIsMobile()
  const [remind, setRemind] = useState(false)
  const [archive, setArchive] = useState(false)
  const [office, setOffice] = useState(false)
  const [restore, setRestore] = useState(false)
  const { actions } = usePortal()
  const nav = useNavigate()
  const manager = state.employees.find(x => x.id === e.managerId)
  const menu = [
    { label: 'Send login link', icon: 'mail', onClick: () => alert(`Login link sent to ${e.email}`) },
    { label: 'Reset portal access', icon: 'lock_reset', onClick: () => alert('Access reset (demo)') },
    { label: 'Change office type', icon: 'domain', onClick: () => setOffice(true) },
    '-' as const, { label: 'Archive employee', icon: 'archive', danger: true, onClick: () => setArchive(true) },
  ]
  return (
    <section className="card" style={{ padding: mobile ? 16 : 24 }}>
      <div className={mobile ? 'col' : 'row-top'} style={{ gap: 20, alignItems: mobile ? 'center' : 'flex-start', textAlign: mobile ? 'center' : undefined }}>
        <Avatar text={initials(e)} size={96} progress={percent} />
        <div className="grow col" style={{ gap: 6, alignSelf: 'center', alignItems: mobile ? 'center' : 'flex-start' }}>
          <div className="row"><h1 className="t-h1">{fullName(e)}</h1><Badge tone={e.status === 'active' ? 'success' : 'neutral'} dot>{e.status === 'active' ? 'Active' : 'Archived'}</Badge></div>
          <span className="t-small c-secondary">{e.position} · {state.departments.find(d => d.id === e.departmentId)?.name}{manager ? ` · reports to ${fullName(manager)}` : ''}</span>
          <div className="row wrap" style={{ gap: 6, justifyContent: mobile ? 'center' : undefined }}>
            <Badge tone="brand">{e.officeType}</Badge><Badge>{e.employment}</Badge><Badge>{e.status === 'archived' && e.archivedAt ? `${dmy(e.workFrom)} – ${dmy(e.archivedAt)} · ${tenure(e.workFrom, e.archivedAt)}` : `Since ${dmy(e.workFrom)} · ${tenure(e.workFrom, today())}`}</Badge>{e.extension && <Badge>Ext. {e.extension}</Badge>}
          </div>
          <div className="row wrap t-small c-secondary hide-mobile" style={{ gap: 16 }}>
            <a className="row link-btn" href={`mailto:${e.email}`}><Icon name="mail" size={16} />{e.email}</a>
            <a className="row link-btn" href={`tel:${e.phone}`}><Icon name="phone" size={16} />{e.phone}</a>
            <span className="row"><Icon name="cake" size={16} />{dmy(e.birthday).slice(0, 5)}</span>
          </div>
        </div>
        {e.status === 'active' && (mobile ? (
          <div className="row" style={{ width: '100%' }}>
            {[['phone', 'Call', () => (location.href = `tel:${e.phone}`)], ['mail', 'E-mail', () => (location.href = `mailto:${e.email}`)], ['notifications', 'Remind', () => setRemind(true)]].map(([i, l, f]) => (
              <button key={l as string} className="btn btn-secondary grow" style={{ flexDirection: 'column', height: 56, gap: 2 }} onClick={f as () => void}><Icon name={i as string} color="var(--color-icon-brand)" /><span className="t-caption-m">{l as string}</span></button>))}
            <MoreMenu items={menu} />
          </div>
        ) : (
          <div className="row">
            <Button icon="notifications" onClick={() => setRemind(true)}>Send reminder</Button>
            {tab === 'profile' && <Button variant="primary" icon="check" form="profile-form" type="submit">Save changes</Button>}
            <MoreMenu items={menu} />
          </div>
        ))}
        {e.status === 'archived' && <Button icon="restore" onClick={() => setRestore(true)}>Restore from Archive</Button>}
      </div>
      {remind && <ReminderDialog employeeIds={[e.id]} onClose={() => setRemind(false)} />}
      {archive && <ArchiveDialog employeeId={e.id} onClose={() => setArchive(false)} onDone={() => nav('/admin/employees')} />}
      {office && <OfficeTypeDialog e={e} onClose={() => setOffice(false)} />}
      {restore && <ConfirmDialog title={`Restore ${fullName(e)}?`} text="The profile becomes active again and appears in Employees." confirm="Restore" icon="restore" onClose={() => setRestore(false)} onConfirm={() => actions.restoreEmployee(e.id)}>
        <Checkbox label={`Send a new login link to ${e.firstName}`} defaultChecked />
      </ConfirmDialog>}
    </section>
  )
}

function OfficeTypeDialog({ e, onClose }: { e: Employee; onClose: () => void }) {
  const { actions } = usePortal()
  const next = e.officeType === 'Internal' ? 'External' : 'Internal'
  return <ConfirmDialog title={`Change office type to ${next}?`} text={`The document checklist switches to ${next}. Missing items are recalculated.`} confirm={`Change to ${next}`} onClose={onClose} onConfirm={() => actions.updateEmployee(e.id, { officeType: next })} />
}

function MissingBanner({ e, fields, docs }: { e: Employee; fields: string[]; docs: string[] }) {
  const [remind, setRemind] = useState(false)
  const lastReminder = usePortal().state.history.find(h => h.employeeId === e.id && h.kind === 'reminder')
  return (
    <>
      <Alert title={`Missing for ${e.officeType}: ${[fields.length && `${fields.length} field${fields.length > 1 ? 's' : ''}`, docs.length && `${docs.length} document${docs.length > 1 ? 's' : ''}`].filter(Boolean).join(', ')}`}
        action={<Button size="s" onClick={() => setRemind(true)}>{lastReminder ? 'Remind again' : 'Send reminder'}</Button>}>
        {[...fields, ...docs.map(d => `${d} (document)`)].join(', ')}.{lastReminder ? ` Last reminder sent ${dmy(lastReminder.at.slice(0, 10))}.` : ''}
      </Alert>
      {remind && <ReminderDialog employeeIds={[e.id]} onClose={() => setRemind(false)} />}
    </>
  )
}

/* ------------------------------ Profile ------------------------------ */
function ChangeRequestCard({ e }: { e: Employee }) {
  const { state, actions } = usePortal()
  const { canApprove } = useSession()
  const [reject, setReject] = useState<string[] | null>(null)
  const pending = state.profileChanges.filter(c => c.employeeId === e.id && c.status === 'pending')
  if (!pending.length) return null
  return (
    <section className="card col" style={{ padding: 16, gap: 12, borderColor: 'var(--color-border-brand)' }}>
      <div className="row wrap">
        <span className="file-tile brand"><Icon name="edit" /></span>
        <div className="grow col gap-4" style={{ minWidth: 200 }}><b className="t-h3">{e.firstName} requested {pending.length} change{pending.length > 1 ? 's' : ''} to the profile</b><span className="t-small c-secondary">Submitted {ago(pending[0].createdAt)} from My profile · not visible in the profile until approved</span></div>
        {canApprove ? <>
          <Button size="s" onClick={() => setReject(pending.map(c => c.id))}>Reject</Button>
          <Button size="s" variant="primary" icon="check" onClick={() => actions.decideProfileChanges(pending.map(c => c.id), 'approved')}>Approve all</Button>
        </> : <Badge tone="warning" dot>Waiting for approval</Badge>}
      </div>
      <div className="card" style={{ background: 'var(--color-bg-subtle)' }}>
        {pending.map(c => (
          <div key={c.id} className="list-row" style={{ flexWrap: 'wrap' }}>
            <span className="t-small c-secondary" style={{ width: 150 }}>{c.label}</span>
            <span className="t-small c-tertiary" style={{ textDecoration: 'line-through' }}>{c.oldValue || '—'}</span><Icon name="arrow_forward" size={16} />
            <b className="t-small-m grow">{c.newValue}{c.note && <span className="t-caption c-secondary" style={{ display: 'block', fontWeight: 400 }}>{c.note}</span>}</b>
            {canApprove && <IconButton icon="close" label="Reject this change" onClick={() => setReject([c.id])} />}
            {canApprove && <IconButton icon="check" label="Approve this change" onClick={() => actions.decideProfileChanges([c.id], 'approved')} />}
          </div>
        ))}
      </div>
      {reject && <RejectChangesDialog changes={pending.filter(c => reject.includes(c.id)).length > 1 ? pending : pending.filter(c => reject.includes(c.id))} onClose={() => setReject(null)} />}
    </section>
  )
}

function ProfileTab({ e }: { e: Employee }) {
  const { state, actions } = usePortal()
  const mobile = useIsMobile()
  const { userId, role } = useSession()
  const self = userId === e.id
  // Only an administrator gives roles; otherwise anyone with the Employees section could make themselves an administrator.
  const roleLocked = e.status === 'archived' || self || !role?.system
  const [d, setD] = useState<Employee>(e)
  useEffect(() => setD(e), [e])
  const dirty = JSON.stringify(d) !== JSON.stringify(e)
  const missing = useMemo(() => missingFields(d, state.documentRules[d.officeType]), [d, state.documentRules])
  const pending = state.profileChanges.filter(c => c.employeeId === e.id && c.status === 'pending')
  const ro = e.status === 'archived'
  const set = <K extends keyof Employee>(k: K) => (ev: { target: { value: string } }) => setD(x => ({ ...x, [k]: ev.target.value || undefined }))
  const f = (k: keyof Employee, label: string, opts: { type?: string; missingKey?: string; help?: string } = {}) => {
    const isMissing = opts.missingKey ? missing.includes(opts.missingKey) : false
    const change = pending.find(c => c.field === k)
    return <TextField label={label} type={opts.type} value={(d[k] as string) ?? ''} onChange={set(k)} disabled={ro} placeholder={isMissing ? 'Not filled' : undefined}
      state={isMissing ? 'missing' : 'default'} help={change ? `Change requested: ${change.newValue}` : isMissing ? 'Required' : opts.help} />
  }
  const germany = d.country === 'Germany'
  return (
    <form id="profile-form" className="stack" onSubmit={ev => { ev.preventDefault(); actions.updateEmployee(e.id, d) }}>
      <ChangeRequestCard e={e} />
      <Card title="Employment" pad>
        <p className="t-caption c-secondary" style={{ marginTop: -8, marginBottom: 12 }}>Office type defines which fields and documents are required</p>
        <div className="form-grid">
          <SelectField label="Office type" value={d.officeType} disabled={ro} onChange={set('officeType')} options={['Internal', 'External']} />
          <SelectField label="Employment type" value={d.employment} disabled={ro} onChange={set('employment')} options={['Full-time', 'Part-time', 'Project-based']} />
          <SelectField label="Department" value={d.departmentId} disabled={ro} onChange={set('departmentId')} options={state.departments.map(x => ({ value: x.id, label: x.name }))} />
          {f('position', 'Position')}
          <SelectField label="Manager" value={d.managerId ?? ''} disabled={ro} onChange={set('managerId')} options={[{ value: '', label: '—' }, ...state.employees.filter(x => x.status === 'active' && x.id !== e.id).map(x => ({ value: x.id, label: fullName(x) }))]} />
          {f('workFrom', 'Work from', { type: 'date' })}
          {f('extension', 'Extension number')}
          {f('contractUntil', 'Contract until', { type: 'date' })}
          <SelectField label="Country (holidays)" value={d.country} disabled={ro} onChange={set('country')} options={['Germany', 'Czechia', 'Ukraine']} />
        </div>
      </Card>
      <Card title="Personal" pad>
        <div className="form-grid">
          {f('lastName', 'Last name')}{f('firstName', 'First name')}{f('birthday', 'Date of birth', { type: 'date' })}
        </div>
        <div className="form-grid two" style={{ marginTop: 16 }}>{f('address', 'Address', { missingKey: 'Address' })}{f('phone', 'Phone · mobile')}</div>
        <div className="form-grid two" style={{ marginTop: 16 }}>{f('email', 'Work e-mail', { type: 'email' })}</div>
      </Card>
      <Card title="Identity & payroll" pad>
        <p className="t-caption c-secondary" style={{ marginTop: -8, marginBottom: 12 }}>* Germany only · ** Ukraine & EU</p>
        <div className="form-grid">
          {f('passport', 'Passport')}{f('intlPassport', 'International passport')}{f('intlPassportCountry', 'Int. passport country')}{f('intlPassportExpiry', 'Int. passport expiry', { type: 'date', missingKey: 'International passport expiry' })}
          {f('residencePermit', 'Residence permit **')}{f('taxId', 'Tax ID (IdNr)', { missingKey: 'Tax ID', help: '11 digits' })}{f('taxClass', `Tax class${germany ? ' *' : ''}`, { missingKey: 'Tax class', help: '1 digit, I–VI' })}
        </div>
        <div className="form-grid two" style={{ marginTop: 16 }}>
          {f('insuranceCompany', 'Health insurance company')}{f('insuranceNumber', 'Insurance number', { help: '12 characters, e.g. 11111111U222' })}
          {f('iban', 'IBAN', { missingKey: 'Bank account (IBAN)' })}{f('bic', 'BIC')}
        </div>
      </Card>
      <Card title="Emergency contact" pad>
        <div className="form-grid two">{f('emergencyName', 'Contact person', { missingKey: 'Emergency contact' })}{f('emergencyPhone', 'Contact phone', { missingKey: 'Emergency contact' })}</div>
      </Card>
      <Card title="Access" pad>
        <div className="row wrap" style={{ gap: 12, alignItems: 'flex-end' }}>
          <SelectField label="Portal role" className="role-select" value={d.roleId ?? ''} disabled={roleLocked} onChange={set('roleId')} options={[{ value: '', label: 'No role' }, ...state.roles.map(r => ({ value: r.id, label: r.name }))]} />
          {d.roleId && !roleLocked && <Button variant="ghost" icon="person_remove" onClick={() => setD(x => ({ ...x, roleId: undefined }))}>Remove role</Button>}
        </div>
        <p className="t-caption c-secondary" style={{ marginTop: 8 }}>{self ? 'You can’t change your own role.' : role?.system ? 'Without a role the employee sees only My space.' : 'Only an administrator can change the role.'} {role?.system && <a className="link-btn" href="#/admin/settings/roles">Manage roles →</a>}</p>
      </Card>
      {!ro && dirty && (
        <div className="row end" style={{ position: 'sticky', bottom: mobile ? 'calc(var(--tabbar-h) + 8px)' : 16, background: 'var(--color-bg-surface)', border: '1px solid var(--color-border-default)', borderRadius: 8, padding: 10, boxShadow: 'var(--shadow-popover)' }}>
          {dirty && <span className="t-small c-secondary grow">You have unsaved changes</span>}
          <Button onClick={() => setD(e)} disabled={!dirty}>Cancel</Button><Button variant="primary" type="submit" icon="check" disabled={!dirty}>Save changes</Button>
        </div>
      )}
    </form>
  )
}

/* ------------------------------ Documents ------------------------------ */
function DocumentsTab({ e }: { e: Employee }) {
  const { state, actions } = usePortal()
  const [upload, setUpload] = useState<{ type?: EmployeeDocument['type'] } | null>(null)
  const [reject, setReject] = useState<EmployeeDocument | null>(null)
  const [request, setRequest] = useState<EmployeeDocument | null>(null)
  const [del, setDel] = useState<EmployeeDocument | null>(null)
  const docs = state.documents.filter(d => d.employeeId === e.id)
  const required = docs.filter(d => d.category === 'required').sort((a, b) => ['missing', 'rejected', 'review', 'approved'].indexOf(a.status) - ['missing', 'rejected', 'review', 'approved'].indexOf(b.status))
  const other = docs.filter(d => d.category === 'other')
  const optional = state.documentRules[e.officeType].filter(r => r.kind === 'Document' && (!r.required || (r.countries && !r.countries.includes(e.country))) && !docs.some(d => d.type === r.item))
  const row = (d: EmployeeDocument) => <DocumentRow key={d.id} d={d} viewer="hr" onRequest={() => setRequest(d)} onApprove={() => actions.decideDocument(d.id, 'approved')} onReject={() => setReject(d)}
    onReplace={() => setUpload({ type: d.type })} onDelete={() => setDel(d)} />
  return (
    <div className="stack">
      <section className="card">
        <div className="card-head"><h3 className="t-h3">Required for {e.officeType} · {e.country} · {required.filter(d => d.status === 'approved').length} of {required.length}</h3><a className="link-btn" href="#/admin/settings">Edit checklist rules →</a></div>
        {required.map(row)}
        {optional.map(r => <div key={r.item} className="list-row"><div className="file-tile"><Icon name="description" color="var(--color-icon-tertiary)" /></div><div className="grow col" style={{ gap: 2 }}><span className="t-small-m">{r.item}</span><span className="t-caption c-secondary">Optional for this employee</span></div><Badge>Optional</Badge><Button size="s" icon="upload" onClick={() => setUpload({ type: r.item as EmployeeDocument['type'] })}>Upload</Button></div>)}
      </section>
      <section className="card">
        <div className="card-head"><h3 className="t-h3">Other documents · {other.length}</h3><Button size="s" icon="upload" onClick={() => setUpload({ type: 'Other' })}>Upload file</Button></div>
        {other.map(row)}{!other.length && <Empty icon="folder_open" title="No other documents" text="Payslips, certificates and confirmations from HR appear here." />}
      </section>
      {upload && <UploadDialog employeeId={e.id} by="hr" type={upload.type} onClose={() => setUpload(null)} />}
      {reject && <RejectDocumentDialog doc={reject} onClose={() => setReject(null)} />}
      {request && <RequestDocumentDialog doc={request} onClose={() => setRequest(null)} />}
      {del && <ConfirmDialog title={`Delete “${del.name}”?`} text={`The file is removed from ${e.firstName}’s documents for good. ${e.firstName} gets a notification.`} confirm="Delete" danger icon="delete" onClose={() => setDel(null)} onConfirm={() => actions.deleteDocument(del.id)} />}
    </div>
  )
}

/* ------------------------------ Vacation ------------------------------ */
function VacationTab({ e }: { e: Employee }) {
  const { state, actions } = usePortal()
  const { canApprove } = useSession()
  const [add, setAdd] = useState(false)
  const [review, setReview] = useState<string | null>(null)
  const [del, setDel] = useState<string | null>(null)
  const [year, setYear] = useState(thisYear())
  const { first, last } = leaveYears(e, state.leaveRequests)
  const list = state.leaveRequests.filter(r => r.employeeId === e.id && r.from.startsWith(year)).sort((a, b2) => b2.from.localeCompare(a.from))
  return (
    <div className="stack">
      <YearSwitch value={year} first={first} last={last} onChange={setYear} />
      <VacationStats employeeId={e.id} year={year} />
      <section className="card">
        <div className="card-head"><h3 className="t-h3">Requests {year}</h3>{e.status === 'active' && <Button size="s" icon="add" onClick={() => setAdd(true)}>Add absence</Button>}</div>
        {list.map(r => <LeaveRow key={r.id} r={r} onClick={() => setReview(r.id)} menu={[
          ...(r.status === 'pending' && canApprove ? [{ label: 'Approve', icon: 'check', onClick: () => actions.decideLeave(r.id, 'approved') }, { label: 'Decline', icon: 'close', onClick: () => setReview(r.id) }] : [{ label: 'View details', icon: 'visibility', onClick: () => setReview(r.id) }]),
          '-', { label: 'Delete request', icon: 'delete', danger: true, onClick: () => setDel(r.id) }]} />)}
        {!list.length && <Empty icon="flight" title={`No requests in ${year}`} />}
      </section>
      {add && <NewLeaveDialog employeeId={e.id} byHr initial={year === thisYear() ? undefined : { from: `${year}-01-02`, to: `${year}-01-02` }} onSaved={from => setYear(from.slice(0, 4))} onClose={() => setAdd(false)} />}
      {review && <ReviewLeaveDrawer requestId={review} onClose={() => setReview(null)} />}
      {del && <ConfirmDialog title="Delete this request?" text="It disappears from the calendar and the balance is recalculated." confirm="Delete" danger icon="delete" onClose={() => setDel(null)} onConfirm={() => actions.deleteLeave(del)} />}
    </div>
  )
}

/* ------------------------------ IT Assets ------------------------------ */
function AssetsTab({ e }: { e: Employee }) {
  const { state, actions } = usePortal()
  const [edit, setEdit] = useState<Asset | 'new' | null>(null)
  const list = state.assets.filter(a => a.assignedTo === e.id)
  return (
    <section className="card">
      <div className="card-head"><h3 className="t-h3">IT Assets <span className="t-small c-tertiary">{list.length}</span></h3>{e.status === 'active' && <Button size="s" icon="add" onClick={() => setEdit('new')}>Add asset</Button>}</div>
      <AssetTable assets={list} onOpen={a => setEdit(a)} menu={a => [{ label: 'Edit', icon: 'edit', onClick: () => setEdit(a) }, { label: 'Unassign', icon: 'link_off', onClick: () => actions.saveAsset({ ...a, assignedTo: undefined }) }]} />
      {!list.length && <Empty icon="devices" title="No company equipment assigned" />}
      {edit && <AssetDialog asset={edit === 'new' ? undefined : edit} employeeId={e.id} onClose={() => setEdit(null)} />}
    </section>
  )
}

/* ------------------------------ History ------------------------------ */
function HistoryTab({ e }: { e: Employee }) {
  const { state } = usePortal()
  const [kind, setKind] = useState('all')
  const list = state.history.filter(h => h.employeeId === e.id && (kind === 'all' || h.kind === kind)).sort((a, b) => b.at.localeCompare(a.at))
  const icon = { job: 'edit', personal: 'person', document: 'description', reminder: 'notifications', leave: 'flight' } as const
  let year = ''
  return (
    <div className="columns">
      <section className="card" style={{ padding: '8px 20px' }}>
        {list.map(h => {
          const y = h.at.slice(0, 4); const head = y !== year; year = y
          return <div key={h.id}>{head && <div className="t-label c-tertiary" style={{ padding: '12px 0 4px' }}>{y}</div>}
            <div className="row-top" style={{ padding: '8px 0', gap: 12 }}><span className="file-tile" style={{ width: 28, height: 28, borderRadius: 14 }}><Icon name={icon[h.kind]} size={16} /></span>
              <div className="col" style={{ gap: 2 }}><span className="t-small-m">{h.text}</span><span className="t-mono c-tertiary">{dmy(h.at.slice(0, 10))} · by {h.by}</span></div></div></div>
        })}
        {!list.length && <Empty icon="history" title="No changes of this kind" />}
      </section>
      <Card title="Show" pad>
        <div className="col">{[['all', 'All changes'], ['job', 'Job, office, manager'], ['personal', 'Personal data'], ['document', 'Documents'], ['reminder', 'Reminders']].map(([v, l]) => <Radio key={v} name="hist" label={l} checked={kind === v} onChange={() => setKind(v)} />)}</div>
      </Card>
    </div>
  )
}
