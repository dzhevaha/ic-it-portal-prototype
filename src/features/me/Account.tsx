/** Employee: my vacation, my profile (changes go to the approver), my IT assets, my documents, settings. */
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import { APPROVER_ID, CURRENT_EMPLOYEE_ID } from '../../data/seed'
import type { Employee, EmployeeDocument, LeaveRequest } from '../../types'
import { balance, completeness, fullName, initials, leaveIcon, missingFields, statusLabel, statusTone } from '../../lib/selectors'
import { ago, dmy, range, today } from '../../lib/date'
import { Alert, Avatar, Badge, Button, Card, Empty, Icon } from '../../components/ui/basics'
import { SelectField, TextArea, TextField, Toggle } from '../../components/ui/forms'
import { Segment } from '../../components/ui/navigation'
import { Dialog, Drawer } from '../../components/ui/overlays'
import { ConfirmDialog, NewLeaveDialog, UploadDialog } from '../shared/dialogs'
import { CommentCard, DocumentRow, LeaveRow, PageHeader, VacationStats } from '../shared/parts'
import { useIsMobile, useSession } from '../../lib/session'
import { ModeSwitch } from '../../components/layout/AppShell'
import { ThemeCard } from '../shared/ThemeCard'
import { AssetTable } from '../shared/assets'

const ME = CURRENT_EMPLOYEE_ID
const useMe = () => { const { state } = usePortal(); return state.employees.find(e => e.id === ME)! }

/* ------------------------------ Vacation ------------------------------ */
export function MeVacation() {
  const { state, actions } = usePortal()
  const me = useMe()
  const [params, setParams] = useSearchParams()
  const [leave, setLeave] = useState(false)
  const [cancel, setCancel] = useState<LeaveRequest | null>(null)
  const [filter, setFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming')
  const open = state.leaveRequests.find(r => r.id === params.get('r'))
  const b = balance(me, state.leaveRequests)
  const mine = state.leaveRequests.filter(r => r.employeeId === ME)
  const list = mine.filter(r => filter === 'all' || (filter === 'upcoming' ? r.to >= today() : r.to < today())).sort((a, c) => (filter === 'upcoming' ? a.from.localeCompare(c.from) : c.from.localeCompare(a.from)))
  const declined = mine.filter(r => r.status === 'declined' && r.to >= today())
  const approver = state.employees.find(e => e.id === APPROVER_ID)
  return (
    <div className="page">
      <PageHeader title="Vacation" subtitle={`${b.entitlement} paid days a year · approved by ${fullName(approver)}`} actions={<Button variant="primary" icon="add" onClick={() => setLeave(true)}>New request</Button>} />
      <VacationStats employeeId={ME} />
      {declined.map(r => <CommentCard key={r.id} title={`${r.type} ${range(r.from, r.to, false)} was declined`} meta={`${r.days} working day${r.days === 1 ? '' : 's'} · decided ${r.decidedAt ? ago(r.decidedAt) : ''}`} comment={r.decisionComment ?? 'No comment'} authorId={r.decidedBy}
        actions={<><Button size="s" variant="primary" icon="edit_calendar" onClick={() => setLeave(true)}>Request other dates</Button><Button size="s" variant="ghost" onClick={() => setParams({ r: r.id })}>Details</Button></>} />)}
      <section className="card">
        <div className="card-head"><h3 className="t-h3">My requests</h3><Segment items={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past' }, { value: 'all', label: 'All' }]} value={filter} onChange={setFilter} /></div>
        {list.map(r => <LeaveRow key={r.id} r={r} onClick={() => setParams({ r: r.id })} menu={r.status === 'pending' || (r.status === 'approved' && r.from > today()) ? [{ label: 'Details', icon: 'visibility', onClick: () => setParams({ r: r.id }) }, '-', { label: 'Cancel request', icon: 'close', danger: true, onClick: () => setCancel(r) }] : undefined} />)}
        {!list.length && <Empty icon="flight" title={filter === 'upcoming' ? 'No upcoming absences' : 'Nothing here'} text="Plan your next vacation with “New request”." />}
      </section>
      {leave && <NewLeaveDialog employeeId={ME} onClose={() => setLeave(false)} />}
      {open && <RequestDrawer r={open} onClose={() => setParams({})} onCancel={() => setCancel(open)} onRetry={() => { setParams({}); setLeave(true) }} />}
      {cancel && <ConfirmDialog title="Cancel this request?" text={`${cancel.type} · ${range(cancel.from, cancel.to)}. ${cancel.status === 'approved' ? 'The days return to your balance.' : 'The request is withdrawn.'}`} confirm="Cancel request" danger icon="close" onClose={() => setCancel(null)} onConfirm={() => { actions.cancelLeave(cancel.id); setParams({}) }} />}
    </div>
  )
}

function RequestDrawer({ r, onClose, onCancel, onRetry }: { r: LeaveRequest; onClose: () => void; onCancel: () => void; onRetry: () => void }) {
  const { state } = usePortal()
  const approver = state.employees.find(e => e.id === (r.decidedBy ?? APPROVER_ID))
  const steps = [{ t: 'Request sent', d: dmy(r.createdAt.slice(0, 10)), done: true }, { t: r.status === 'pending' ? `Waiting for ${fullName(approver)}` : r.status === 'cancelled' ? 'Cancelled by you' : `${statusLabel(r.status)} by ${fullName(approver)}`, d: r.decidedAt ? dmy(r.decidedAt.slice(0, 10)) : '', done: r.status !== 'pending' }]
  const canCancel = r.status === 'pending' || (r.status === 'approved' && r.from > today())
  return (
    <Drawer title={r.type} onClose={onClose} footer={<>{canCancel && <Button variant="danger" icon="close" onClick={onCancel}>Cancel request</Button>}<span className="grow" />{r.status === 'declined' ? <Button variant="primary" icon="edit_calendar" onClick={onRetry}>Request other dates</Button> : <Button onClick={onClose}>Close</Button>}</>}>
      <div className="row"><span className="file-tile brand"><Icon name={leaveIcon(r.type)} /></span><div className="grow col gap-4"><b className="t-h3">{range(r.from, r.to)}</b><span className="t-small c-secondary">{r.days} working day{r.days === 1 ? '' : 's'}{r.halfDay ? ' · half day' : ''}</span></div><Badge tone={statusTone(r.status)} dot>{statusLabel(r.status)}</Badge></div>
      {r.note && <div className="card list-row"><span className="t-small c-secondary" style={{ width: 90 }}>Note</span><span className="t-small">{r.note}</span></div>}
      <div className="col" style={{ gap: 0 }}>{steps.map((s, i) => <div key={i} className="row-top" style={{ gap: 10, paddingBottom: 14 }}><Icon name={s.done ? 'check_circle' : 'radio_button_unchecked'} color={s.done ? 'var(--color-icon-success)' : 'var(--color-icon-tertiary)'} /><div className="col gap-4"><span className="t-small-m">{s.t}</span>{s.d && <span className="t-caption c-tertiary">{s.d}</span>}</div></div>)}</div>
      {r.status === 'declined' && <CommentCard title="Reason" comment={r.decisionComment ?? 'No comment'} authorId={r.decidedBy} />}
    </Drawer>
  )
}

/* ------------------------------ Profile ------------------------------ */
type EditableKey = 'phone' | 'address' | 'emergencyName' | 'emergencyPhone' | 'iban' | 'bic' | 'insuranceCompany' | 'insuranceNumber' | 'taxId' | 'taxClass' | 'intlPassportCountry' | 'intlPassportExpiry'
const EDITABLE: { k: EditableKey; label: string; type?: string; help?: string; missing?: string }[] = [
  { k: 'phone', label: 'Phone · mobile' }, { k: 'address', label: 'Address', missing: 'Address' },
  { k: 'emergencyName', label: 'Emergency contact person', missing: 'Emergency contact' }, { k: 'emergencyPhone', label: 'Emergency contact phone', missing: 'Emergency contact' },
  { k: 'iban', label: 'IBAN', missing: 'Bank account (IBAN)' }, { k: 'bic', label: 'BIC' },
  { k: 'insuranceCompany', label: 'Health insurance company' }, { k: 'insuranceNumber', label: 'Insurance number', help: 'e.g. 11111111U222' },
  { k: 'taxId', label: 'Tax ID (IdNr)', help: '11 digits', missing: 'Tax ID' }, { k: 'taxClass', label: 'Tax class', help: '1 digit, I–VI', missing: 'Tax class' },
  { k: 'intlPassportCountry', label: 'International passport country' },
  { k: 'intlPassportExpiry', label: 'International passport expiry', type: 'date', missing: 'International passport expiry' },
]
const validate = (k: EditableKey, v: string) => !v ? '' : k === 'taxId' && !/^\d{11}$/.test(v.replace(/\s/g, '')) ? 'Tax ID has 11 digits' : k === 'taxClass' && !/^[1-6]$/.test(v) ? 'One digit from 1 to 6' : k === 'iban' && !/^[A-Z]{2}\d{2}[A-Z0-9 ]{10,30}$/.test(v.toUpperCase()) ? 'Check the IBAN format' : ''

export function MyProfile() {
  const { state, actions } = usePortal()
  const me = useMe()
  const mobile = useIsMobile()
  const [params, setParams] = useSearchParams()
  const [d, setD] = useState<Record<EditableKey, string>>(() => Object.fromEntries(EDITABLE.map(f => [f.k, (me[f.k] as string) ?? ''])) as Record<EditableKey, string>)
  useEffect(() => setD(Object.fromEntries(EDITABLE.map(f => [f.k, (me[f.k] as string) ?? ''])) as Record<EditableKey, string>), [me])
  const missing = missingFields(me, state.documentRules[me.officeType])
  const c = completeness(me, state.documents, state.documentRules[me.officeType])
  const pending = state.profileChanges.filter(x => x.employeeId === ME && x.status === 'pending')
  const rejected = state.profileChanges.filter(x => x.employeeId === ME && x.status === 'rejected').slice(-3)
  const changed = EDITABLE.filter(f => (d[f.k] ?? '') !== ((me[f.k] as string) ?? ''))
  const errors = Object.fromEntries(EDITABLE.map(f => [f.k, validate(f.k, d[f.k])]))
  const invalid = changed.some(f => errors[f.k])
  const dept = state.departments.find(x => x.id === me.departmentId)
  const manager = state.employees.find(e => e.id === me.managerId)
  const submit = () => actions.submitProfileChanges(ME, changed.map(f => ({ field: f.k as keyof Employee, label: f.label, oldValue: (me[f.k] as string) ?? '', newValue: d[f.k] })))
  const ro: [string, string][] = [['Position', me.position], ['Department', dept?.name ?? ''], ['Manager', fullName(manager)], ['Office type', me.officeType], ['Employment', me.employment], ['Work from', dmy(me.workFrom)], ['Work e-mail', me.email], ['Extension', me.extension ?? '—'], ['Passport', me.passport ?? '—'], ['Residence permit', me.residencePermit ?? '—']]
  return (
    <div className="page">
      {mobile && <ModeSwitch />}
      {mobile && <Link to="/me/settings" className="card list-row clickable" style={{ textDecoration: 'none', color: 'inherit' }}><Icon name="tune" color="var(--color-icon-brand)" /><div className="grow col" style={{ gap: 0 }}><span className="t-body-m">Settings</span><span className="t-caption c-secondary">Theme, notifications, language</span></div><Icon name="chevron_right" /></Link>}
      <section className="card row wrap" style={{ padding: mobile ? 16 : 24, gap: 20 }}>
        <Avatar text={initials(me)} size={mobile ? 64 : 88} progress={c.percent} />
        <div className="grow col gap-4"><h1 className="t-h1">{fullName(me)}</h1><span className="t-small c-secondary">{me.position} · {dept?.name}</span>
          <span className={`t-small-m ${c.percent < 100 ? 'c-accent' : 'c-secondary'}`}>Profile {c.percent}% complete{c.missing ? ` · ${c.missing} item${c.missing > 1 ? 's' : ''} missing` : ''}</span></div>
        {!mobile && <Button icon="edit_note" onClick={() => setParams({ hr: '1' })}>Request change to HR data</Button>}
      </section>
      {rejected.map(r => <CommentCard key={r.id} title={`Your ${r.label.toLowerCase()} change was rejected`} meta={`You asked: ${r.newValue}`} comment={r.comment ?? ''} authorId={APPROVER_ID} actions={<Button size="s" onClick={() => document.getElementById(`f-${r.field}`)?.focus()}>Correct and resend</Button>} />)}
      {pending.length > 0 && <Alert tone="info" icon="hourglass_top" title={`${pending.length} change${pending.length > 1 ? 's' : ''} waiting for approval`}>{pending.map(p => `${p.label}: ${p.newValue}`).join(' · ')}. Sent {ago(pending[0].createdAt)}.</Alert>}
      <Card title="Personal & payroll data" pad>
        <p className="t-caption c-secondary" style={{ marginTop: -8, marginBottom: 12 }}>You can edit these fields. Changes are applied after approval.</p>
        {[EDITABLE.filter(f => (f.k !== 'taxClass' || me.country === 'Germany') && !f.k.startsWith('intlPassport')), EDITABLE.filter(f => f.k.startsWith('intlPassport'))].map((group, gi) => (
        <div key={gi} className="form-grid two" style={gi ? { marginTop: 16 } : undefined}>
          {group.map(f => {
            const isMissing = !!f.missing && missing.includes(f.missing) && !d[f.k]
            const p = pending.find(x => x.field === f.k)
            return <TextField key={f.k} id={`f-${f.k}`} label={f.label} type={f.type} value={d[f.k]} onChange={ev => setD(x => ({ ...x, [f.k]: ev.target.value }))}
              state={errors[f.k] ? 'error' : isMissing ? 'missing' : 'default'} placeholder={isMissing ? 'Required by HR' : undefined}
              help={errors[f.k] || (p ? `Waiting for approval: ${p.newValue}` : isMissing ? 'Required' : f.help)} />
          })}
        </div>))}
      </Card>
      <Card title="Managed by HR" action={<button className="link-btn" onClick={() => setParams({ hr: '1' })}>Request a change</button>}>
        {ro.map(([k, v]) => <div key={k} className="list-row"><span className="t-small c-secondary" style={{ width: 150 }}>{k}</span><span className="t-small-m grow">{v}</span><Icon name="lock" size={16} color="var(--color-icon-tertiary)" /></div>)}
      </Card>
      <MyAssets />
      {changed.length > 0 && (
        <div className="row end" style={{ position: 'sticky', bottom: mobile ? 'calc(var(--tabbar-h) + 8px)' : 16, background: 'var(--color-bg-surface)', border: '1px solid var(--color-border-default)', borderRadius: 8, padding: 10, boxShadow: 'var(--shadow-popover)', zIndex: 5 }}>
          <span className="t-small c-secondary grow">{changed.length} change{changed.length > 1 ? 's' : ''} · applied after approval</span>
          <Button onClick={() => setD(Object.fromEntries(EDITABLE.map(f => [f.k, (me[f.k] as string) ?? ''])) as Record<EditableKey, string>)}>Discard</Button>
          <Button variant="primary" icon="send" disabled={invalid} onClick={submit}>Send for approval</Button>
        </div>
      )}
      {mobile && <Button block icon="edit_note" onClick={() => setParams({ hr: '1' })}>Request change to HR data</Button>}
      {params.get('hr') && <HrChangeDialog onClose={() => setParams({})} options={ro} />}
    </div>
  )
}

/** Company equipment the employee has — read-only, maintained by the admin in IT Assets. */
function MyAssets() {
  const { state } = usePortal()
  const list = state.assets.filter(a => a.assignedTo === ME)
  return (
    <Card title={<>IT Assets <span className="t-small c-tertiary">{list.length}</span></>}>
      {list.length ? <AssetTable assets={list} /> : <Empty icon="devices" title="No company equipment assigned" />}
    </Card>
  )
}

function HrChangeDialog({ onClose, options }: { onClose: () => void; options: [string, string][] }) {
  const { state, actions } = usePortal()
  const [field, setField] = useState(options[0][0])
  const [value, setValue] = useState('')
  const [why, setWhy] = useState('')
  const { approverName } = useSession()
  const current = options.find(o => o[0] === field)?.[1] ?? ''
  // Fields that store an id or a fixed value are chosen from a list, so the approved change writes a valid value.
  const choices: Record<string, { value: string; label: string }[]> = {
    Department: state.departments.map(d => ({ value: d.id, label: d.name })),
    Manager: state.employees.filter(e => e.status === 'active' && e.id !== ME).map(e => ({ value: e.id, label: fullName(e) })),
    'Office type': ['Internal', 'External'].map(v => ({ value: v, label: v })),
    Employment: ['Full-time', 'Part-time', 'Project-based'].map(v => ({ value: v, label: v })),
  }
  const list = choices[field]
  const shown = list?.find(o => o.value === value)?.label ?? (field === 'Work from' ? dmy(value) : value.trim())
  const keyOf: Record<string, keyof Employee> = { Position: 'position', Department: 'departmentId', Manager: 'managerId', 'Office type': 'officeType', Employment: 'employment', 'Work from': 'workFrom', 'Work e-mail': 'email', Extension: 'extension', Passport: 'passport', 'Residence permit': 'residencePermit' }
  return (
    <Dialog title="Request change to HR data" subtitle={`${approverName} approves the change or replies with a comment.`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="send" disabled={!value.trim()} onClick={() => { actions.submitProfileChanges(ME, [{ field: keyOf[field], label: field, oldValue: current, newValue: shown, value: value.trim(), note: why.trim() || undefined }]); onClose() }}>Send request</Button></>}>
      <SelectField label="What should change" value={field} onChange={ev => { setField(ev.target.value); setValue('') }} options={options.map(o => o[0])} help={`Now: ${current}`} />
      {list ? <SelectField label="New value *" value={value} onChange={ev => setValue(ev.target.value)} options={[{ value: '', label: 'Choose' }, ...list.filter(o => o.label !== current)]} />
        : <TextField label="New value *" type={field === 'Work from' ? 'date' : undefined} value={value} onChange={ev => setValue(ev.target.value)} autoFocus />}
      <TextArea label="Comment (optional)" value={why} onChange={ev => setWhy(ev.target.value)} placeholder="e.g. New passport issued on 12.11.2026" />
    </Dialog>
  )
}

/* ------------------------------ Documents ------------------------------ */
export function MyDocuments() {
  const { state, actions } = usePortal()
  const me = useMe()
  const [params, setParams] = useSearchParams()
  const [upload, setUpload] = useState<{ type?: EmployeeDocument['type'] } | null>(params.get('upload') ? {} : null)
  const [del, setDel] = useState<EmployeeDocument | null>(null)
  useEffect(() => { if (params.get('upload')) { setUpload({}); setParams({}, { replace: true }) } }, [params, setParams])
  const docs = state.documents.filter(d => d.employeeId === ME)
  const order = ['rejected', 'missing', 'review', 'approved']
  const required = useMemo(() => docs.filter(d => d.category === 'required').sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status)), [docs])
  const other = docs.filter(d => d.category === 'other')
  const done = required.filter(d => d.status === 'approved' || d.status === 'review').length
  return (
    <div className="page">
      <PageHeader title="My documents" subtitle={`${done} of ${required.length} required documents provided · ${me.officeType} · ${me.country}`} actions={<Button variant="primary" icon="upload" onClick={() => setUpload({})}>Upload document</Button>} />
      {required.filter(d => d.status === 'rejected').map(d => <CommentCard key={d.id} title={`${d.name} was rejected`} meta={d.dueDate ? `Please upload a new file by ${dmy(d.dueDate)}` : undefined} comment={d.comment ?? ''} authorId="e8" actions={<Button size="s" variant="primary" icon="upload" onClick={() => setUpload({ type: d.type })}>Upload again</Button>} />)}
      <section className="card">
        <div className="card-head"><h3 className="t-h3">Required by HR</h3><span className="t-mono c-secondary">{done}/{required.length}</span></div>
        <div className="bar" style={{ margin: '0 16px 12px' }}><span style={{ width: `${(done / Math.max(1, required.length)) * 100}%` }} /></div>
        {required.map(d => <DocumentRow key={d.id} d={d} viewer="employee" onUpload={() => setUpload({ type: d.type })} onDelete={() => setDel(d)} />)}
      </section>
      <section className="card">
        <div className="card-head"><h3 className="t-h3">Other documents · {other.length}</h3><Button size="s" icon="upload" onClick={() => setUpload({ type: 'Other' })}>Upload</Button></div>
        {other.map(d => <DocumentRow key={d.id} d={d} viewer="employee" onDelete={() => setDel(d)} />)}
        {!other.length && <Empty icon="folder_open" title="No other documents" text="Payslips and confirmations from HR appear here." />}
      </section>
      {upload && <UploadDialog employeeId={ME} by="employee" type={upload.type} onClose={() => setUpload(null)} />}
      {del && <ConfirmDialog title={`Delete “${del.name}”?`} text={del.category === 'required' ? 'The document becomes missing again and HR is notified.' : 'The file is removed for good.'} confirm="Delete" danger icon="delete" onClose={() => setDel(null)} onConfirm={() => actions.deleteDocument(del.id)} />}
    </div>
  )
}

/* ------------------------------ Settings ------------------------------ */
export function MeSettings() {
  const me = useSession().user
  const mobile = useIsMobile()
  const [prefs, setPrefs] = useState<{ email: boolean; portal: boolean; birthdays: boolean; news: boolean; language: string }>(() => {
    const defaults = { email: true, portal: true, birthdays: true, news: false, language: 'English' }
    try { return { ...defaults, ...JSON.parse(localStorage.getItem('icit-prefs') ?? '{}') } } catch { return defaults }
  })
  const set = (k: string, v: unknown) => { const n = { ...prefs, [k]: v }; setPrefs(n); try { localStorage.setItem('icit-prefs', JSON.stringify(n)) } catch { /* ignore */ } }
  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <PageHeader title="Settings" subtitle={me.email} />
      <Card title="Notifications" pad>
        <div className="col" style={{ gap: 14 }}>
          <Toggle label="E-mail me about approvals, rejections and reminders" checked={prefs.email} onChange={ev => set('email', ev.target.checked)} />
          <Toggle label="Show notifications in the portal" checked={prefs.portal} onChange={ev => set('portal', ev.target.checked)} />
          <Toggle label="Colleagues’ birthdays" checked={prefs.birthdays} onChange={ev => set('birthdays', ev.target.checked)} />
          <Toggle label="Weekly news digest by e-mail" checked={prefs.news} onChange={ev => set('news', ev.target.checked)} />
        </div>
      </Card>
      {mobile && <ThemeCard />}
      <Card title="Language" pad>
        <SelectField label="Portal language" value={prefs.language} onChange={ev => set('language', ev.target.value)} options={['English', 'Deutsch', 'Українська', 'Čeština']} help="Translations are planned for the next iteration." />
      </Card>
      <Card title="Account" pad>
        <p className="t-small c-secondary">You sign in with your Microsoft 365 account. Password and two-factor settings are managed there.</p>
      </Card>
    </div>
  )
}
