/** Dialogs shared by HR and employee flows. Each one calls exactly one store action on submit. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { usePortal } from '../../store/PortalStore'
import { useSession } from '../../lib/session'
import type { DocumentType, EmployeeDocument, LeaveType, ProfileChange } from '../../types'
import { balance, completeness, fullName, initials } from '../../lib/selectors'
import { addDays, dmy, range, today, workingDays } from '../../lib/date'
import { Alert, Avatar, Button, Icon } from '../../components/ui/basics'
import { Checkbox, Radio, SelectField, TextArea, TextField, Toggle } from '../../components/ui/forms'
import { Segment } from '../../components/ui/navigation'
import { Dialog, Drawer } from '../../components/ui/overlays'
import { checkFile, keepFile } from '../../lib/files'
import { FilePreview, PreviewDialog } from './preview'

const LEAVE_TYPES: LeaveType[] = ['Paid vacation', 'Sick leave', 'Unpaid leave']

/** New absence: an employee request (pending) or an HR entry (approved immediately). */
export function NewLeaveDialog({ employeeId, byHr, onClose, onSaved, initial }: { employeeId?: string; byHr?: boolean; onClose: () => void; onSaved?: (from: string) => void; initial?: { from?: string; to?: string; type?: LeaveType } }) {
  const { state, actions } = usePortal()
  const people = state.employees.filter(e => e.status === 'active')
  const [who, setWho] = useState(employeeId ?? people[0].id)
  const [type, setType] = useState<LeaveType>(initial?.type ?? (byHr ? 'Sick leave' : 'Paid vacation'))
  const [from, setFrom] = useState(initial?.from ?? addDays(today(), 31))
  const [to, setTo] = useState(initial?.to ?? addDays(today(), 33))
  const [half, setHalf] = useState(false)
  const [note, setNote] = useState('')
  const e = state.employees.find(x => x.id === who)!
  const days = half ? 0.5 : to >= from ? workingDays(from, to, e.country) : 0
  const bal = balance(e, state.leaveRequests, from.slice(0, 4))
  const invalid = to < from || days === 0
  return (
    <Dialog title={byHr ? 'Add absence' : 'New request'} subtitle={byHr ? 'Added by HR as approved. The employee gets a notification.' : undefined} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={byHr ? 'add' : 'send'} disabled={invalid}
        onClick={() => { actions.createLeave({ employeeId: who, type, from, to: half ? from : to, halfDay: half, note: note || undefined }, byHr); onSaved?.(from); onClose() }}>
        {byHr ? 'Add absence' : 'Send'}</Button></>}>
      {byHr && !employeeId && <SelectField label="Employee" value={who} onChange={ev => setWho(ev.target.value)} options={people.map(p => ({ value: p.id, label: fullName(p) }))} />}
      <SelectField label="Type" value={type} onChange={ev => setType(ev.target.value as LeaveType)} options={LEAVE_TYPES} />
      <div className="form-grid two">
        <TextField label="From" type="date" value={from} onChange={ev => { setFrom(ev.target.value); if (ev.target.value > to) setTo(ev.target.value) }} />
        <TextField label="To" type="date" value={half ? from : to} disabled={half} min={from} onChange={ev => setTo(ev.target.value)} state={to < from ? 'error' : 'default'} help={to < from ? 'End date is before start date' : undefined} />
      </div>
      <Toggle label="Half day" checked={half} onChange={ev => setHalf(ev.target.checked)} />
      <TextField label="Note (optional)" value={note} onChange={ev => setNote(ev.target.value)} placeholder="Add a comment" />
      <div className="row between" style={{ padding: '10px 12px', background: 'var(--color-bg-subtle)', borderRadius: 6 }}>
        <b className="t-small-m">{days} working day{days === 1 ? '' : 's'}</b>
        {type === 'Paid vacation' && <span className="t-mono c-secondary">{bal.left - days} left after</span>}
      </div>
    </Dialog>
  )
}

/** Review of a leave request: details, approve or decline with a required reason. */
export function ReviewLeaveDrawer({ requestId, onClose }: { requestId: string; onClose: () => void }) {
  const { state, actions } = usePortal()
  const r = state.leaveRequests.find(x => x.id === requestId)!
  const e = state.employees.find(x => x.id === r.employeeId)!
  const { canApprove } = useSession()
  const [decision, setDecision] = useState<'approve' | 'decline'>('approve')
  const [reason, setReason] = useState('')
  const bal = balance(e, state.leaveRequests, r.from.slice(0, 4))
  const rows: [string, string][] = [['Type', r.type], ['Dates', range(r.from, r.to)], ['Duration', `${r.days} working day${r.days === 1 ? '' : 's'}`],
    ...(r.type === 'Paid vacation' ? [['Balance after', `${r.status === 'pending' ? bal.left - r.days : bal.left} of ${bal.entitlement} days`] as [string, string]] : []), ['Requested', dmy(r.createdAt.slice(0, 10))], ...(r.note ? [['Note', r.note] as [string, string]] : [])]
  const submit = () => { actions.decideLeave(r.id, decision === 'approve' ? 'approved' : 'declined', decision === 'decline' ? reason : undefined); onClose() }
  return (
    <Drawer title="Vacation request" onClose={onClose} footer={<><Button onClick={onClose}>{canApprove && r.status === 'pending' ? 'Cancel' : 'Close'}</Button>
      {!canApprove || r.status !== 'pending' ? null : decision === 'approve' ? <Button variant="primary" icon="check" onClick={submit}>Approve</Button> : <Button variant="danger" icon="close" disabled={!reason.trim()} onClick={submit}>Decline request</Button>}</>}>
      <div className="row"><Avatar text={initials(e)} /><div className="col gap-4"><b className="t-small-m">{fullName(e)}</b><span className="t-caption c-secondary">{e.position} · {e.officeType}</span></div></div>
      <div className="card">{rows.map(([k, v]) => <div key={k} className="list-row"><span className="t-small c-secondary" style={{ width: 140 }}>{k}</span><b className="t-small-m">{v}</b></div>)}</div>
      {r.status === 'pending' && !canApprove ? <Alert tone="info" icon="hourglass_top" title="Waiting for approval">You can see the request, but only the approver can approve or decline it.</Alert>
      : r.status === 'pending' ? <>
        <div className="col"><span className="t-small-m">Decision</span>
          <Segment block items={[{ value: 'approve', label: 'Approve' }, { value: 'decline', label: 'Decline' }]} value={decision} onChange={setDecision} /></div>
        {decision === 'decline' && <TextArea label="Reason for declining *" value={reason} onChange={ev => setReason(ev.target.value)} autoFocus placeholder="Explain why and suggest other dates" help={`Required. ${e.firstName} sees this comment in the request and notifications.`} />}
      </> : <Alert tone={r.status === 'approved' ? 'success' : 'danger'} title={`Already ${r.status}`}>{r.decisionComment}</Alert>}
    </Drawer>
  )
}

/** Generic confirm. */
export function ConfirmDialog({ title, text, confirm, danger, icon, onConfirm, onClose, children }: { title: string; text?: string; confirm: string; danger?: boolean; icon?: string; onConfirm: () => void; onClose: () => void; children?: ReactNode }) {
  return (
    <Dialog title={title} subtitle={text} onClose={onClose} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} icon={icon} onClick={() => { onConfirm(); onClose() }}>{confirm}</Button></>}>
      {children}
    </Dialog>
  )
}

/** HR rejects some of the pending profile changes; comment is required and visible to the employee. */
export function RejectChangesDialog({ changes, onClose }: { changes: ProfileChange[]; onClose: () => void }) {
  const { state, actions } = usePortal()
  const e = state.employees.find(x => x.id === changes[0].employeeId)!
  const [picked, setPicked] = useState<string[]>(changes.length === 1 ? [changes[0].id] : [])
  const [comment, setComment] = useState('')
  return (
    <Dialog title="Reject profile changes" subtitle={`${e.firstName} gets your comment in notifications and on the profile, and can correct and resend the change.`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" icon="close" disabled={!picked.length || !comment.trim()} onClick={() => { actions.decideProfileChanges(picked, 'rejected', comment); onClose() }}>Reject {picked.length || ''} change{picked.length === 1 ? '' : 's'}</Button></>}>
      <span className="t-small-m c-secondary">Changes to reject</span>
      <div className="card">
        {changes.map(c => (
          <label key={c.id} className="list-row clickable" style={{ background: picked.includes(c.id) ? 'var(--color-bg-danger-subtle)' : undefined }}>
            <input type="checkbox" className="sr-only" checked={picked.includes(c.id)} onChange={ev => setPicked(p => ev.target.checked ? [...p, c.id] : p.filter(x => x !== c.id))} />
            <Checkbox checked={picked.includes(c.id)} readOnly tabIndex={-1} />
            <span className="t-small c-secondary" style={{ width: 120 }}>{c.label}</span><b className="t-small-m grow">{c.newValue}</b>
          </label>
        ))}
      </div>
      {changes.length > 1 && <span className="t-caption c-tertiary">Not selected changes stay in the request — you can approve them separately.</span>}
      <TextArea label={`Comment for ${e.firstName} *`} value={comment} onChange={ev => setComment(ev.target.value)} placeholder="What is wrong and what should be done" help="Required. Visible to the employee." />
    </Dialog>
  )
}

const REJECT_REASONS = ['Unreadable or cut off', 'Wrong document', 'Expired', 'Other']
export function RejectDocumentDialog({ doc, onClose }: { doc: EmployeeDocument; onClose: () => void }) {
  const { state, actions } = usePortal()
  const e = state.employees.find(x => x.id === doc.employeeId)!
  const [reason, setReason] = useState(REJECT_REASONS[0])
  const [comment, setComment] = useState('')
  const [again, setAgain] = useState(true)
  const [due, setDue] = useState(addDays(today(), 11))
  const [preview, setPreview] = useState(false)
  return (
    <Dialog title={`Reject document · ${doc.name}`} subtitle={`${e.firstName} gets your comment${again ? ' and a request to upload the document again' : ''}.`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" icon="close" disabled={!comment.trim()} onClick={() => { actions.decideDocument(doc.id, 'rejected', { comment: `${reason}: ${comment}`, requestNew: again, dueDate: due }); onClose() }}>{again ? 'Reject and request again' : 'Reject'}</Button></>}>
      <div className="row" style={{ padding: '10px 12px', background: 'var(--color-bg-subtle)', borderRadius: 6 }}>
        <Icon name="description" /><div className="grow col gap-4"><b className="t-small-m">{doc.fileName}</b><span className="t-caption c-secondary">{doc.sizeKb} KB · uploaded {doc.uploadedAt ? dmy(doc.uploadedAt.slice(0, 10)) : ''}</span></div>
        <Button variant="ghost" size="s" icon="visibility" onClick={() => setPreview(true)}>Preview</Button>
      </div>
      <div className="col"><span className="t-small-m c-secondary">Reason</span>{REJECT_REASONS.map(r => <Radio key={r} name="reason" label={r} checked={reason === r} onChange={() => setReason(r)} />)}</div>
      <TextArea label={`Comment for ${e.firstName} *`} value={comment} onChange={ev => setComment(ev.target.value)} placeholder="e.g. The scan is cut off on the right side" help="Required. Visible to the employee." />
      <div className="row wrap" style={{ alignItems: 'flex-end', gap: 16 }}>
        <span className="grow"><Toggle label="Request a new upload" checked={again} onChange={ev => setAgain(ev.target.checked)} /></span>
        {again && <TextField label="Due date" type="date" value={due} onChange={ev => setDue(ev.target.value)} style={{ width: 180 }} />}
      </div>
      {preview && <PreviewDialog doc={doc} onClose={() => setPreview(false)} />}
    </Dialog>
  )
}

const DOC_TYPES: DocumentType[] = ['Passport', 'International passport', 'Residence permit', 'Employment contract', 'Non-disclosure agreement', 'Diploma', 'Photograph', 'Taxpayer ID', 'Insurance card', 'Other']
/** Upload: employee uploads go to review, HR uploads are approved immediately. */
export function UploadDialog({ employeeId, by, type, onClose }: { employeeId: string; by: 'employee' | 'hr'; type?: DocumentType; onClose: () => void }) {
  const { state, actions } = usePortal()
  const e = state.employees.find(x => x.id === employeeId)!
  const [docType, setDocType] = useState<DocumentType>(type ?? 'Residence permit')
  const [name, setName] = useState('')
  const [file, setFile] = useState<{ name: string; size: number; url: string } | null>(null)
  const [error, setError] = useState('')
  const kept = useRef(false)
  useEffect(() => () => { if (file && !kept.current) URL.revokeObjectURL(file.url) }, [file])
  const [valid, setValid] = useState('')
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const needsExpiry = ['International passport', 'Residence permit', 'Passport'].includes(docType)
  const pick = (f?: File | null) => {
    if (!f) return
    const problem = checkFile(f); setError(problem)
    if (!problem) setFile({ name: f.name, size: Math.max(1, Math.round(f.size / 1024)), url: URL.createObjectURL(f) })
  }
  const submit = () => {
    const fileId = crypto.randomUUID?.() ?? String(Date.now())
    kept.current = true; keepFile(fileId, file!.url)
    actions.uploadDocument({ employeeId, type: docType, name: docType === 'Other' ? name : undefined, fileName: file!.name, fileId, sizeKb: file!.size, validUntil: valid || undefined }, by); onClose()
  }
  return (
    <Dialog title={by === 'hr' ? `Upload document for ${e.firstName}` : `Upload ${docType === 'Other' ? 'document' : docType}`} subtitle={by === 'hr' ? 'The file is added as approved — no review needed.' : 'PDF, JPG or PNG · up to 10 MB. HR will check it.'} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="upload" disabled={!file || (docType === 'Other' && !name)} onClick={submit}>Upload</Button></>}>
      {!type && <SelectField label="Document type" value={docType} onChange={ev => setDocType(ev.target.value as DocumentType)} options={DOC_TYPES} />}
      {docType === 'Other' && <TextField label="Name *" value={name} onChange={ev => setName(ev.target.value)} placeholder="e.g. Certificate of employment" />}
      {!file && <div className={`drop-zone ${over ? 'over' : ''}`} onClick={() => input.current?.click()} onDragOver={ev => { ev.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={ev => { ev.preventDefault(); setOver(false); pick(ev.dataTransfer.files[0]) }}>
        <Icon name="upload" color="var(--color-icon-brand)" /><b className="t-small-m">Drop a file or browse</b><span className="t-caption c-tertiary">PDF, JPG, PNG · up to 10 MB</span>
        <input ref={input} type="file" hidden accept=".pdf,.jpg,.jpeg,.png" onChange={ev => pick(ev.target.files?.[0])} />
      </div>}
      {error && <Alert tone="danger" title="The file was not added">{error}</Alert>}
      {file && <div className="card"><FilePreview url={file.url} fileName={file.name} compact /><div className="row" style={{ padding: '8px 10px' }}><Icon name="description" /><span className="grow t-small truncate" style={{ minWidth: 0 }}>{file.name} · {file.size} KB</span><button className="icon-btn plain" aria-label="Remove file" onClick={() => setFile(null)}><Icon name="close" /></button></div></div>}
      {needsExpiry && <TextField label="Valid until" type="date" value={valid} onChange={ev => setValid(ev.target.value)} help="Used for expiry reminders" />}
    </Dialog>
  )
}

export function RequestDocumentDialog({ doc, onClose }: { doc: EmployeeDocument; onClose: () => void }) {
  const { state, actions } = usePortal()
  const e = state.employees.find(x => x.id === doc.employeeId)!
  const [due, setDue] = useState(addDays(today(), 18))
  const [msg, setMsg] = useState('')
  return (
    <Dialog title={`Request ${doc.name}`} subtitle={`${e.firstName} gets a task in the checklist, an e-mail and a portal notification.`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="send" onClick={() => { actions.requestDocument(doc.id, { dueDate: due, message: msg }); onClose() }}>Send request</Button></>}>
      <TextField label="Due date" type="date" value={due} onChange={ev => setDue(ev.target.value)} />
      <TextArea label="Message (optional)" value={msg} onChange={ev => setMsg(ev.target.value)} placeholder="e.g. Please upload both sides of the card" />
    </Dialog>
  )
}

export function ReminderDialog({ employeeIds, onClose }: { employeeIds: string[]; onClose: () => void }) {
  const { state, actions } = usePortal()
  const [msg, setMsg] = useState('')
  const people = state.employees.filter(e => employeeIds.includes(e.id))
  const summary = useMemo(() => people.map(p => `${fullName(p)} (${completeness(p, state.documents, state.documentRules[p.officeType]).missing} missing)`).join(', '), [people, state])
  return (
    <Dialog title={people.length === 1 ? `Send reminder to ${people[0].firstName}` : `Send reminder to ${people.length} employees`} subtitle={`${summary} get an e-mail and a portal notification with their missing items.`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="notifications" onClick={() => { actions.sendReminder(employeeIds, msg || undefined); onClose() }}>Send reminder</Button></>}>
      <TextArea label="Message (optional)" value={msg} onChange={ev => setMsg(ev.target.value)} placeholder="e.g. Please complete your profile by Friday" />
    </Dialog>
  )
}

export function ArchiveDialog({ employeeId, onClose, onDone }: { employeeId: string; onClose: () => void; onDone?: () => void }) {
  const { state, actions } = usePortal()
  const e = state.employees.find(x => x.id === employeeId)!
  const [date, setDate] = useState('2026-12-31')
  const [reason, setReason] = useState('Resignation')
  const [revoke, setRevoke] = useState(true)
  const assets = state.assets.filter(x => x.assignedTo === employeeId)
  return (
    <Dialog title={`Archive ${fullName(e)}?`} subtitle="The profile moves to Archive and becomes read-only. Documents are kept for the legal retention period. You can restore it later." onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" icon="archive" onClick={() => { actions.archiveEmployee(employeeId, { date, reason }); onClose(); onDone?.() }}>Archive employee</Button></>}>
      <div className="form-grid two">
        <TextField label="Last working day" type="date" value={date} onChange={ev => setDate(ev.target.value)} />
        <SelectField label="Reason" value={reason} onChange={ev => setReason(ev.target.value)} options={['Resignation', 'End of contract', 'Dismissal', 'Retirement', 'Other']} />
      </div>
      <TextArea label="Note for HR (optional)" placeholder="e.g. Hand-over done with Anna Weber" />
      {assets.length > 0 && <Alert tone="accent" icon="devices" title={`${e.firstName} has ${assets.length} IT asset${assets.length > 1 ? 's' : ''}`}>{assets.map(a => a.model).join(', ')}. Collect them before the last working day — they stay assigned until you change it in IT Assets.</Alert>}
      <Toggle label="Revoke portal access on the last working day" checked={revoke} onChange={ev => setRevoke(ev.target.checked)} />
    </Dialog>
  )
}
