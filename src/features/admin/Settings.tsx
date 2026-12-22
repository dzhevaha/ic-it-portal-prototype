/** HR settings: document rules per office type, departments, roles & access, integrations.
 *  Iteration 1 has no vacation policies: the same 30 days apply to everybody and one approver decides on all requests. */
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import type { Department, OfficeType } from '../../types'
import { fullName } from '../../lib/selectors'
import { Badge, Button, Icon } from '../../components/ui/basics'
import { SelectField, TextField, Toggle } from '../../components/ui/forms'
import { MoreMenu, Segment, Tabs } from '../../components/ui/navigation'
import { Dialog } from '../../components/ui/overlays'
import { ConfirmDialog } from '../shared/dialogs'
import { PageHeader } from '../shared/parts'
import { Roles } from './Roles'

type Tab = 'documents' | 'departments' | 'roles' | 'integrations'

export function AdminSettings() {
  const { tab = 'documents' } = useParams()
  const nav = useNavigate()
  const [reset, setReset] = useState(false)
  const { actions } = usePortal()
  return (
    <div className="page">
      <PageHeader title="Settings" subtitle="Rules that apply to all employees" actions={<Button variant="ghost" icon="restart_alt" onClick={() => setReset(true)}>Reset demo data</Button>} />
      <div style={{ overflowX: 'auto' }}>
        <Tabs value={tab as Tab} onChange={t => nav(t === 'documents' ? '/admin/settings' : `/admin/settings/${t}`)} items={[{ value: 'documents', label: 'Document rules' }, { value: 'departments', label: 'Departments' }, { value: 'roles', label: 'Roles & access' }, { value: 'integrations', label: 'Integrations' }]} />
      </div>
      {tab === 'documents' && <DocumentRules />}
      {tab === 'departments' && <Departments />}
      {tab === 'roles' && <Roles />}
      {tab === 'integrations' && <Integrations />}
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
