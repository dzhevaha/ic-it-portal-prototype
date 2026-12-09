/** HR settings: document rules per office type, departments, vacation policies, roles & access, integrations. */
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import type { Department, LeaveType, OfficeType, Role, VacationPolicy } from '../../types'
import { fullName, initials } from '../../lib/selectors'
import { Avatar, Badge, Button, Card, Icon } from '../../components/ui/basics'
import { Checkbox, SearchInput, SelectField, TextField, Toggle } from '../../components/ui/forms'
import { MoreMenu, Segment, Tabs } from '../../components/ui/navigation'
import { Dialog } from '../../components/ui/overlays'
import { ConfirmDialog } from '../shared/dialogs'
import { PageHeader } from '../shared/parts'
import { ThemeCard } from '../shared/ThemeCard'
import { useIsMobile } from '../../lib/session'

type Tab = 'documents' | 'departments' | 'vacation' | 'roles' | 'integrations' | 'appearance'

export function AdminSettings() {
  const { tab = 'documents' } = useParams()
  const nav = useNavigate()
  const [reset, setReset] = useState(false)
  const { actions } = usePortal()
  const mobile = useIsMobile()
  return (
    <div className="page">
      <PageHeader title="Settings" subtitle="Rules that apply to all employees" actions={<Button variant="ghost" icon="restart_alt" onClick={() => setReset(true)}>Reset demo data</Button>} />
      <div style={{ overflowX: 'auto' }}>
        <Tabs value={tab as Tab} onChange={t => nav(t === 'documents' ? '/admin/settings' : `/admin/settings/${t}`)} items={[{ value: 'documents', label: 'Document rules' }, { value: 'departments', label: 'Departments' }, { value: 'vacation', label: 'Vacation policies' }, { value: 'roles', label: 'Roles & access' }, { value: 'integrations', label: 'Integrations' }, ...(mobile ? [{ value: 'appearance' as Tab, label: 'Appearance' }] : [])]} />
      </div>
      {tab === 'documents' && <DocumentRules />}
      {tab === 'departments' && <Departments />}
      {tab === 'vacation' && <Policies />}
      {tab === 'roles' && <Roles />}
      {tab === 'integrations' && <Integrations />}
      {tab === 'appearance' && mobile && <div style={{ maxWidth: 760 }}><ThemeCard /></div>}
      {reset && <ConfirmDialog title="Reset demo data?" text="All changes you made in this prototype are discarded and the initial data is restored." confirm="Reset" danger icon="restart_alt" onClose={() => setReset(false)} onConfirm={actions.resetDemo} />}
    </div>
  )
}

function DocumentRules() {
  const { state, actions } = usePortal()
  const [office, setOffice] = useState<OfficeType>('Internal')
  const rules = state.documentRules[office]
  const affected = state.employees.filter(e => e.status === 'active' && e.officeType === office).length
  return (
    <>
      <div className="row wrap between"><Segment items={[{ value: 'Internal', label: 'Internal' }, { value: 'External', label: 'External' }]} value={office} onChange={setOffice} /><span className="t-small c-secondary">Applies to {affected} active {office.toLowerCase()} employees</span></div>
      <section className="card">
        <div className="list-row t-label c-tertiary" style={{ background: 'var(--color-bg-subtle)' }}><span className="grow">Item</span><span style={{ width: 90 }} className="hide-mobile">Kind</span><span style={{ width: 90 }}>Required</span><span style={{ width: 110 }} className="hide-mobile">Expiry check</span></div>
        {rules.map(r => (
          <div key={r.item} className="list-row">
            <div className="grow col" style={{ gap: 2 }}><span className="t-small-m">{r.item}</span>{r.countries && <span className="t-caption c-secondary">Only for: {r.countries.join(', ')}</span>}</div>
            <span style={{ width: 90 }} className="hide-mobile"><Badge>{r.kind}</Badge></span>
            <span style={{ width: 90 }}><Toggle aria-label={`${r.item} required`} checked={r.required} onChange={ev => actions.setRule(office, r.item, { required: ev.target.checked })} /></span>
            <span style={{ width: 110 }} className="hide-mobile">{r.kind === 'Document' ? <Toggle aria-label={`${r.item} expiry check`} checked={r.expiryCheck} onChange={ev => actions.setRule(office, r.item, { expiryCheck: ev.target.checked })} /> : <span className="c-tertiary">—</span>}</span>
          </div>
        ))}
      </section>
      <p className="t-caption c-tertiary">Changes apply immediately: missing items and profile completeness are recalculated for everyone.</p>
    </>
  )
}

function Departments() {
  const { state, actions } = usePortal()
  const [edit, setEdit] = useState<Partial<Department> | null>(null)
  const [del, setDel] = useState<Department | null>(null)
  return (
    <>
      <div className="row end"><Button variant="primary" icon="add" onClick={() => setEdit({})}>Add department</Button></div>
      <section className="card">
        {state.departments.map(d => {
          const head = state.employees.find(e => e.id === d.headId)
          const n = state.employees.filter(e => e.status === 'active' && e.departmentId === d.id).length
          return (
            <div key={d.id} className="list-row">
              <div className="file-tile brand"><Icon name="workspaces" /></div>
              <div className="grow col" style={{ gap: 2 }}><span className="t-small-m">{d.name}</span><span className="t-caption c-secondary">{n} employee{n === 1 ? '' : 's'}{head ? ` · head: ${fullName(head)}` : ''}</span></div>
              <MoreMenu items={[{ label: 'Rename / change head', icon: 'edit', onClick: () => setEdit(d) }, '-', { label: 'Delete', icon: 'delete', danger: true, onClick: () => setDel(d) }]} />
            </div>
          )
        })}
      </section>
      {edit && <DepartmentDialog d={edit} onClose={() => setEdit(null)} />}
      {del && (state.employees.some(e => e.status === 'active' && e.departmentId === del.id)
        ? <Dialog title={`Can’t delete ${del.name}`} subtitle="Move its employees to another department first." onClose={() => setDel(null)} footer={<Button onClick={() => setDel(null)}>OK</Button>} />
        : <ConfirmDialog title={`Delete ${del.name}?`} confirm="Delete" danger icon="delete" onClose={() => setDel(null)} onConfirm={() => actions.deleteDepartment(del.id)} />)}
    </>
  )
}

function DepartmentDialog({ d, onClose }: { d: Partial<Department>; onClose: () => void }) {
  const { state, actions } = usePortal()
  const [name, setName] = useState(d.name ?? '')
  const [head, setHead] = useState(d.headId ?? '')
  return (
    <Dialog title={d.id ? 'Edit department' : 'Add department'} onClose={onClose} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!name.trim()} onClick={() => { actions.saveDepartment({ id: d.id, name, headId: head || undefined }); onClose() }}>{d.id ? 'Save' : 'Add'}</Button></>}>
      <TextField label="Name *" value={name} onChange={ev => setName(ev.target.value)} autoFocus />
      <SelectField label="Head of department" value={head} onChange={ev => setHead(ev.target.value)} options={[{ value: '', label: '—' }, ...state.employees.filter(e => e.status === 'active').map(e => ({ value: e.id, label: fullName(e) }))]} />
    </Dialog>
  )
}

function Policies() {
  const { state } = usePortal()
  return <div className="columns" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>{state.vacationPolicies.map(p => <PolicyCard key={p.officeType} p={p} />)}</div>
}

function PolicyCard({ p }: { p: VacationPolicy }) {
  const { actions } = usePortal()
  const [d, setD] = useState(p)
  const dirty = JSON.stringify(d) !== JSON.stringify(p)
  return (
    <Card title={`${p.officeType} employees`} action={<Button size="s" variant="primary" disabled={!dirty} onClick={() => actions.savePolicy(d)}>Save</Button>} pad>
      <div className="form-grid two">
        <TextField label="Paid vacation days / year" type="number" min={0} value={d.daysPerYear} onChange={ev => setD({ ...d, daysPerYear: Number(ev.target.value) })} />
        <TextField label="Carry over, max days" type="number" min={0} value={d.carryOver} onChange={ev => setD({ ...d, carryOver: Number(ev.target.value) })} />
        <TextField label="Carried days expire" value={d.carryOverExpires} onChange={ev => setD({ ...d, carryOverExpires: ev.target.value })} />
        <SelectField label="Approver" value={d.approver} onChange={ev => setD({ ...d, approver: ev.target.value as VacationPolicy['approver'] })} options={['HR', 'Manager']} />
      </div>
      <div className="col" style={{ marginTop: 16 }}><span className="field-label">Absence types</span>
        {(Object.keys(d.types) as (LeaveType | 'Half days')[]).map(t => <Toggle key={t} label={t} checked={d.types[t]} onChange={ev => setD({ ...d, types: { ...d.types, [t]: ev.target.checked } })} />)}
      </div>
    </Card>
  )
}

const ROLE_LABEL: Record<Role, string> = { admin: 'Administrator', hr: 'HR', 'office-manager': 'Office manager', employee: 'Employee' }
const ROLE_TEXT: Record<Role, string> = { admin: 'Everything, including settings and roles', hr: 'Employees, documents, vacation approvals, news', 'office-manager': 'Vacation calendar and news', employee: 'Own profile, documents, vacation; reads news' }

function Roles() {
  const { state, actions } = usePortal()
  const mobile = useIsMobile()
  const [q, setQ] = useState('')
  const [add, setAdd] = useState(false)
  const privileged = state.employees.filter(e => e.status === 'active' && e.roles.some(r => r !== 'employee') && (!q || fullName(e).toLowerCase().includes(q.toLowerCase())))
  return (
    <>
      <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        {(['admin', 'hr', 'office-manager', 'employee'] as Role[]).map(r => <div key={r} className="card stat"><span className="t-label c-tertiary">{ROLE_LABEL[r]}</span><span className="t-number">{state.employees.filter(e => e.status === 'active' && e.roles.includes(r)).length}</span><span className="t-caption c-secondary">{ROLE_TEXT[r]}</span></div>)}
      </div>
      <div className="row wrap between"><div style={{ width: mobile ? '100%' : 280 }}><SearchInput value={q} onChange={setQ} placeholder="Search people with roles" /></div><Button variant="primary" icon="add" onClick={() => setAdd(true)}>Grant role</Button></div>
      <section className="card">
        {privileged.map(e => (
          <div key={e.id} className="list-row" style={{ flexWrap: 'wrap' }}>
            <Avatar text={initials(e)} /><div className="grow col" style={{ gap: 0, minWidth: 160 }}><span className="t-small-m">{fullName(e)}</span><span className="t-caption c-secondary">{e.position}</span></div>
            <div className="row wrap" style={{ gap: 14 }}>{(['admin', 'hr', 'office-manager'] as Role[]).map(r => <Checkbox key={r} label={ROLE_LABEL[r]} checked={e.roles.includes(r)} disabled={e.id === 'e8' && r === 'admin'} onChange={ev => actions.setRoles(e.id, ev.target.checked ? [...e.roles, r] : e.roles.filter(x => x !== r))} />)}</div>
          </div>
        ))}
      </section>
      <p className="t-caption c-tertiary">You can’t remove your own Administrator role.</p>
      {add && <GrantDialog onClose={() => setAdd(false)} />}
    </>
  )
}

function GrantDialog({ onClose }: { onClose: () => void }) {
  const { state, actions } = usePortal()
  const people = state.employees.filter(e => e.status === 'active')
  const [who, setWho] = useState(people.find(e => e.roles.length === 1)?.id ?? people[0].id)
  const [role, setRole] = useState<Role>('office-manager')
  const e = people.find(x => x.id === who)!
  return (
    <Dialog title="Grant role" onClose={onClose} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={e.roles.includes(role)} onClick={() => { actions.setRoles(who, [...e.roles, role]); onClose() }}>Grant</Button></>}>
      <SelectField label="Employee" value={who} onChange={ev => setWho(ev.target.value)} options={people.map(p => ({ value: p.id, label: fullName(p) }))} />
      <SelectField label="Role" value={role} onChange={ev => setRole(ev.target.value as Role)} options={(['office-manager', 'hr', 'admin'] as Role[]).map(r => ({ value: r, label: ROLE_LABEL[r] }))} help={ROLE_TEXT[role]} />
    </Dialog>
  )
}

function Integrations() {
  const { state, actions } = usePortal()
  const [manage, setManage] = useState<string | null>(null)
  const it = state.integrations.find(i => i.id === manage)
  return (
    <>
      <div className="columns" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
        {state.integrations.map(i => (
          <section key={i.id} className="card col" style={{ padding: 16, gap: 10 }}>
            <div className="row"><span className="file-tile brand"><Icon name={i.icon} /></span><b className="t-body-m grow">{i.name}</b>{i.connected ? <Badge tone="success" dot>Connected</Badge> : <Badge>Not connected</Badge>}</div>
            <p className="t-small c-secondary grow">{i.description}</p>
            <div className="row end">{i.connected ? <Button size="s" onClick={() => setManage(i.id)}>{i.actionLabel}</Button> : <Button size="s" variant="primary" icon="link" onClick={() => actions.setIntegration(i.id, true)}>Connect</Button>}</div>
          </section>
        ))}
      </div>
      {it && <Dialog title={it.name} subtitle={it.description} onClose={() => setManage(null)} width={480}
        footer={<><Button variant="danger" icon="link_off" onClick={() => { actions.setIntegration(it.id, false); setManage(null) }}>Disconnect</Button><span className="grow" /><Button onClick={() => setManage(null)}>Close</Button></>}>
        <div className="card">{[['Status', 'Connected'], ['Last sync', 'Today, 03:00'], ['Account', 'intercomputer.com']].map(([k, v]) => <div key={k} className="list-row"><span className="t-small c-secondary" style={{ width: 110 }}>{k}</span><b className="t-small-m">{v}</b></div>)}</div>
        <Button icon="sync" onClick={() => alert('Sync started (demo)')}>Sync now</Button>
      </Dialog>}
    </>
  )
}
