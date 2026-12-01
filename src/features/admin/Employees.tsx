import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import type { Employment, OfficeType } from '../../types'
import { completeness, fullName, initials } from '../../lib/selectors'
import { dmy } from '../../lib/date'
import { Avatar, Badge, Button, Empty, Icon } from '../../components/ui/basics'
import { SearchInput, Toggle } from '../../components/ui/forms'
import { FilterChip, Segment } from '../../components/ui/navigation'
import { ArchiveDialog, ConfirmDialog, ReminderDialog, UploadDialog } from '../shared/dialogs'
import { PageHeader } from '../shared/parts'
import { useIsMobile } from '../../lib/session'

const EMPLOYMENT: { value: string; label: string; match: Employment[] }[] = [
  { value: 'fp', label: 'Full / part-time', match: ['Full-time', 'Part-time'] },
  { value: 'pb', label: 'Project-based', match: ['Project-based'] },
]

export function AdminEmployees() {
  const { state } = usePortal()
  const nav = useNavigate()
  const mobile = useIsMobile()
  const [params, setParams] = useSearchParams()
  const office = (params.get('office') as OfficeType) ?? 'Internal'
  const [q, setQ] = useState('')
  const [deps, setDeps] = useState<string[]>([])
  const [empl, setEmpl] = useState<string[]>([])
  const [incomplete, setIncomplete] = useState(params.get('incomplete') === '1')
  const [selected, setSelected] = useState<string[]>([])
  const [remind, setRemind] = useState(false)
  const [archive, setArchive] = useState(false)
  const [upload, setUpload] = useState(params.get('upload') === '1')
  const active = state.employees.filter(e => e.status === 'active')
  const archived = state.employees.filter(e => e.status === 'archived').length
  const rows = useMemo(() => active.filter(e => e.officeType === office)
    .filter(e => !q || `${fullName(e)} ${e.position} ${e.phone} ${e.email}`.toLowerCase().includes(q.toLowerCase()))
    .filter(e => !deps.length || deps.includes(e.departmentId))
    .filter(e => !empl.length || EMPLOYMENT.find(x => x.value === empl[0])!.match.includes(e.employment))
    .map(e => ({ e, c: completeness(e, state.documents, state.documentRules[e.officeType]) }))
    .filter(x => !incomplete || x.c.missing > 0)
    .sort((a, b) => b.c.missing - a.c.missing || fullName(a.e).localeCompare(fullName(b.e))), [active, office, q, deps, empl, incomplete, state])
  const dept = (id: string) => state.departments.find(d => d.id === id)?.name ?? '—'
  const allOn = rows.length > 0 && rows.every(r => selected.includes(r.e.id))
  const filtersOn = deps.length || empl.length || incomplete || q
  return (
    <div className="page">
      <PageHeader title={<>Employees <span className="t-small c-tertiary">{active.length} active</span></>}
        actions={<><Button icon="archive" onClick={() => nav('/admin/employees/archive')}>Archive · {archived}</Button><Button variant="primary" icon="person_add" onClick={() => nav('/admin/employees/new')}>Add employee</Button></>} />
      <div className="row wrap" style={{ gap: 12 }}>
        <Segment value={office} onChange={v => { setParams(v === 'Internal' ? {} : { office: v }); setSelected([]) }}
          items={(['Internal', 'External'] as OfficeType[]).map(o => ({ value: o, label: o, n: active.filter(e => e.officeType === o).length }))} />
      </div>
      <div className="row wrap" style={{ gap: 8 }}>
        <div style={{ width: mobile ? '100%' : 260 }}><SearchInput value={q} onChange={setQ} placeholder="Name, position, phone…" /></div>
        <FilterChip label="Department" multi value={deps} onChange={setDeps} options={state.departments.map(d => ({ value: d.id, label: d.name, n: active.filter(e => e.departmentId === d.id && e.officeType === office).length }))} />
        <FilterChip label="Employment" value={empl} onChange={setEmpl} options={EMPLOYMENT.map(o => ({ value: o.value, label: o.label }))} />
        <Toggle label={`Only incomplete profiles · ${active.filter(e => e.officeType === office && completeness(e, state.documents, state.documentRules[e.officeType]).missing).length}`} checked={incomplete} onChange={e => setIncomplete(e.target.checked)} />
        <span className="grow" />
        {filtersOn ? <button className="link-btn" onClick={() => { setQ(''); setDeps([]); setEmpl([]); setIncomplete(false) }}>Clear filters</button> : null}
      </div>
      {selected.length > 0 && (
        <div className="row" style={{ background: 'var(--color-bg-inverse)', color: '#fff', borderRadius: 6, padding: '8px 12px' }}>
          <b className="t-small-m grow">{selected.length} selected</b>
          <Button size="s" variant="ghost" icon="notifications" style={{ color: '#fff' }} onClick={() => setRemind(true)}>Send reminder</Button>
          <Button size="s" variant="ghost" icon="archive" style={{ color: '#fff' }} onClick={() => setArchive(true)}>Archive</Button>
          <button className="icon-btn plain" aria-label="Clear selection" onClick={() => setSelected([])}><Icon name="close" color="#fff" /></button>
        </div>
      )}
      <section className="card">
        {mobile ? rows.map(({ e, c }) => (
          <div key={e.id} className="list-row clickable" onClick={() => nav(`/admin/employees/${e.id}`)}>
            <Avatar text={initials(e)} progress={c.percent} />
            <div className="grow col" style={{ gap: 0 }}><b className="t-small-m truncate">{fullName(e)}</b><span className="t-caption c-secondary truncate">{e.position} · {e.city}</span></div>
            {c.missing ? <Badge tone="accent" dot>{c.missing} missing</Badge> : <Badge tone="success">Complete</Badge>}<Icon name="chevron_right" />
          </div>
        )) : (
          <div className="table-wrap"><table className="table">
            <thead><tr className="t-label c-tertiary">
              <th style={{ width: 40 }}><input type="checkbox" aria-label="Select all" checked={allOn} onChange={() => setSelected(allOn ? [] : rows.map(r => r.e.id))} /></th>
              <th>Employee</th><th>Department</th><th>Office type</th><th>Employment</th><th>Profile</th><th style={{ width: 32 }} />
            </tr></thead>
            <tbody>{rows.map(({ e, c }) => {
              const on = selected.includes(e.id)
              return (
                <tr key={e.id} className={`clickable ${on ? 'selected' : ''}`} onClick={() => nav(`/admin/employees/${e.id}`)}>
                  <td onClick={ev => ev.stopPropagation()}><input type="checkbox" aria-label={`Select ${fullName(e)}`} checked={on} onChange={() => setSelected(s => on ? s.filter(x => x !== e.id) : [...s, e.id])} /></td>
                  <td><div className="row"><Avatar text={initials(e)} progress={c.percent} /><div className="col" style={{ gap: 0 }}><b className="t-small-m">{fullName(e)}</b><span className="t-caption c-secondary">{e.position}</span></div></div></td>
                  <td className="t-small">{dept(e.departmentId)}</td>
                  <td><Badge tone={e.officeType === 'Internal' ? 'brand' : 'neutral'}>{e.officeType}</Badge> <span className="t-small c-secondary">{e.city}</span></td>
                  <td className="t-small">{e.employment}</td>
                  <td>{c.missing ? <Badge tone="accent" dot>{c.missing} missing</Badge> : <Badge tone="success">Complete</Badge>}</td>
                  <td><Icon name="chevron_right" /></td>
                </tr>
              )
            })}</tbody>
          </table></div>
        )}
        {!rows.length && <Empty icon="person_search" title="No employees match the filters" />}
        <div className="row t-caption c-secondary" style={{ padding: '10px 16px', borderTop: '1px solid var(--color-border-default)' }}>{rows.length} of {active.filter(e => e.officeType === office).length}{filtersOn ? ' · filtered' : ''}</div>
      </section>
      {remind && <ReminderDialog employeeIds={selected} onClose={() => { setRemind(false); setSelected([]) }} />}
      {archive && (selected.length === 1
        ? <ArchiveDialog employeeId={selected[0]} onClose={() => setArchive(false)} onDone={() => setSelected([])} />
        : <BulkArchive ids={selected} onClose={() => setArchive(false)} onDone={() => setSelected([])} />)}
      {upload && <UploadPicker onClose={() => setUpload(false)} />}
    </div>
  )
}

function BulkArchive({ ids, onClose, onDone }: { ids: string[]; onClose: () => void; onDone: () => void }) {
  const { actions } = usePortal()
  return <ConfirmDialog title={`Archive ${ids.length} employees?`} text="Profiles move to Archive and become read-only. You can restore them later." confirm="Archive" danger icon="archive" onClose={onClose}
    onConfirm={() => { ids.forEach(id => actions.archiveEmployee(id, { date: '2026-12-31', reason: 'Other' })); onDone() }} />
}

/** "New → Upload document" from the top bar: choose the employee first. */
function UploadPicker({ onClose }: { onClose: () => void }) {
  const { state } = usePortal()
  const [who, setWho] = useState<string | null>(null)
  if (who) return <UploadDialog employeeId={who} by="hr" onClose={onClose} />
  return <ConfirmDialog title="Upload document" text="Choose the employee" confirm="Continue" onClose={onClose} onConfirm={() => {}}>
    <select className="control" onChange={e => setWho(e.target.value)} defaultValue=""><option value="" disabled>Select employee…</option>{state.employees.filter(e => e.status === 'active').map(e => <option key={e.id} value={e.id}>{fullName(e)}</option>)}</select>
  </ConfirmDialog>
}

export function AdminArchive() {
  const { state, actions } = usePortal()
  const [restore, setRestore] = useState<string | null>(null)
  const [year, setYear] = useState<string[]>([])
  const list = state.employees.filter(e => e.status === 'archived' && (!year.length || e.archivedAt?.startsWith(year[0]))).sort((a, b) => (b.archivedAt ?? '').localeCompare(a.archivedAt ?? ''))
  const years = [...new Set(state.employees.filter(e => e.archivedAt).map(e => e.archivedAt!.slice(0, 4)))]
  const e = state.employees.find(x => x.id === restore)
  return (
    <div className="page">
      <PageHeader back={{ to: '/admin/employees', label: 'Employees' }} title={<>Archive <span className="t-small c-tertiary">{list.length} former employees · read-only</span></>} />
      <div className="alert alert-info"><Icon name="info" /><div className="col gap-4"><b className="t-body-m">Archived profiles are read-only</b><span className="t-small c-secondary">Documents are kept for the legal retention period. Restore an employee to make the profile active again.</span></div></div>
      <div className="row"><FilterChip label="Left in" value={year} onChange={setYear} options={years.map(y => ({ value: y, label: y }))} /></div>
      <section className="card"><div className="table-wrap"><table className="table">
        <thead><tr className="t-label c-tertiary"><th>Employee</th><th>Department</th><th>Office type</th><th>Worked</th><th>Left on</th><th>Reason</th><th /></tr></thead>
        <tbody>{list.map(x => (
          <tr key={x.id}>
            <td><div className="row"><Avatar text={initials(x)} /><div className="col" style={{ gap: 0 }}><b className="t-small-m">{fullName(x)}</b><span className="t-caption c-secondary">{x.position}</span></div></div></td>
            <td className="t-small">{state.departments.find(d => d.id === x.departmentId)?.name}</td>
            <td className="t-small">{x.officeType} · {x.city}</td>
            <td className="t-mono c-secondary">{x.workFrom.slice(0, 4)} – {x.archivedAt?.slice(0, 4)}</td>
            <td className="t-mono">{dmy(x.archivedAt)}</td>
            <td className="t-small c-secondary">{x.archiveReason}</td>
            <td><div className="row"><Button size="s" variant="ghost" icon="restore" onClick={() => setRestore(x.id)}>Restore</Button><Link to={`/admin/employees/${x.id}`} aria-label="Open profile"><Icon name="chevron_right" /></Link></div></td>
          </tr>
        ))}</tbody>
      </table></div>{!list.length && <Empty icon="archive" title="Archive is empty" />}</section>
      {e && <ConfirmDialog title={`Restore ${fullName(e)}?`} text="The profile becomes active again and appears in Employees." confirm="Restore" icon="restore" onClose={() => setRestore(null)} onConfirm={() => actions.restoreEmployee(e.id)}>
        <Toggle label={`Send a new login link to ${e.firstName}`} defaultChecked />
      </ConfirmDialog>}
    </div>
  )
}
