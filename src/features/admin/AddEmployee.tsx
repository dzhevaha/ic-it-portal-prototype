/** Add employee — 2 steps: employment & contacts → access & invite. Required checklist is created from the office type rules. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import type { Employee, Employment, OfficeType, Role } from '../../types'
import { fullName } from '../../lib/selectors'
import { today } from '../../lib/date'
import { Alert, Button, Card, Icon } from '../../components/ui/basics'
import { Checkbox, SelectField, TextField, Toggle } from '../../components/ui/forms'
import { Segment } from '../../components/ui/navigation'
import { PageHeader } from '../shared/parts'

type Draft = { firstName: string; lastName: string; email: string; phone: string; position: string; departmentId: string; managerId: string; officeType: OfficeType; employment: Employment; country: Employee['country']; city: string; workFrom: string; birthday: string; roles: Role[] }

export function AddEmployee() {
  const { state, actions } = usePortal()
  const nav = useNavigate()
  const [step, setStep] = useState<1 | 2>(1)
  const [invite, setInvite] = useState(true)
  const [touched, setTouched] = useState(false)
  const [d, setD] = useState<Draft>({ firstName: '', lastName: '', email: '', phone: '', position: '', departmentId: 'dev', managerId: '', officeType: 'Internal', employment: 'Full-time', country: 'Germany', city: 'Dortmund', workFrom: today(), birthday: '1995-01-01', roles: ['employee'] })
  const set = (k: keyof Draft) => (ev: { target: { value: string } }) => setD(x => ({ ...x, [k]: ev.target.value }))
  const required: (keyof Draft)[] = ['firstName', 'lastName', 'email', 'position']
  const err = (k: keyof Draft) => touched && !d[k] ? 'error' as const : 'default' as const
  const valid = required.every(k => d[k]) && /.+@.+\..+/.test(d.email)
  const docs = state.documentRules[d.officeType].filter(r => r.kind === 'Document' && r.required && (!r.countries || r.countries.includes(d.country)))
  const next = () => { setTouched(true); if (valid) setStep(2) }
  const create = () => {
    const id = actions.addEmployee({ ...d, managerId: d.managerId || undefined, address: '' })
    nav(`/admin/employees/${id}`)
  }
  return (
    <div className="page" style={{ maxWidth: 880 }}>
      <PageHeader title="Add employee" subtitle={`Step ${step} of 2 · ${step === 1 ? 'Employment and contacts' : 'Access and invite'}`} back={{ to: '/admin/employees', label: 'Employees' }} />
      <div className="row" style={{ gap: 8 }}>
        {[1, 2].map(n => <div key={n} style={{ flex: 1, height: 4, borderRadius: 2, background: n <= step ? 'var(--color-bg-brand)' : 'var(--color-bg-muted)' }} />)}
      </div>
      {step === 1 ? <>
        <Card title="Office type" pad>
          <Segment items={[{ value: 'Internal', label: 'Internal' }, { value: 'External', label: 'External' }]} value={d.officeType} onChange={v => setD(x => ({ ...x, officeType: v }))} />
          <p className="t-caption c-secondary" style={{ marginTop: 8 }}>Defines which fields and documents the employee has to provide and which vacation policy applies.</p>
        </Card>
        <Card title="Person" pad>
          <div className="form-grid two">
            <TextField label="First name *" value={d.firstName} onChange={set('firstName')} state={err('firstName')} help={err('firstName') === 'error' ? 'Required' : undefined} autoFocus />
            <TextField label="Last name *" value={d.lastName} onChange={set('lastName')} state={err('lastName')} help={err('lastName') === 'error' ? 'Required' : undefined} />
            <TextField label="Work e-mail *" type="email" value={d.email} onChange={set('email')} placeholder="name@intercomputer.com" state={touched && !/.+@.+\..+/.test(d.email) ? 'error' : 'default'} help={touched && !/.+@.+\..+/.test(d.email) ? 'Enter a valid e-mail — the invite goes here' : undefined} />
            <TextField label="Phone" value={d.phone} onChange={set('phone')} placeholder="+49 …" />
            <TextField label="Date of birth" type="date" value={d.birthday} onChange={set('birthday')} />
          </div>
        </Card>
        <Card title="Employment" pad>
          <div className="form-grid">
            <TextField label="Position *" value={d.position} onChange={set('position')} state={err('position')} help={err('position') === 'error' ? 'Required' : undefined} />
            <SelectField label="Department" value={d.departmentId} onChange={set('departmentId')} options={state.departments.map(x => ({ value: x.id, label: x.name }))} />
            <SelectField label="Manager" value={d.managerId} onChange={set('managerId')} options={[{ value: '', label: '—' }, ...state.employees.filter(e => e.status === 'active').map(e => ({ value: e.id, label: fullName(e) }))]} />
            <SelectField label="Employment type" value={d.employment} onChange={set('employment')} options={['Full-time', 'Part-time', 'Project-based']} />
            <TextField label="Work from" type="date" value={d.workFrom} onChange={set('workFrom')} />
            <SelectField label="Country (holidays)" value={d.country} onChange={set('country')} options={['Germany', 'Czechia', 'Ukraine']} />
            <TextField label="City" value={d.city} onChange={set('city')} />
          </div>
        </Card>
        <div className="row end"><Button onClick={() => nav('/admin/employees')}>Cancel</Button><Button variant="primary" icon="arrow_forward" onClick={next}>Next</Button></div>
      </> : <>
        <Card title="Portal access" pad>
          <div className="row wrap" style={{ gap: 20 }}>
            {(['employee', 'office-manager', 'hr', 'admin'] as Role[]).map(r => <Checkbox key={r} label={{ employee: 'Employee', 'office-manager': 'Office manager', hr: 'HR', admin: 'Administrator' }[r]} checked={d.roles.includes(r)} disabled={r === 'employee'}
              onChange={ev => setD(x => ({ ...x, roles: ev.target.checked ? [...x.roles, r] : x.roles.filter(y => y !== r) }))} />)}
          </div>
        </Card>
        <Card title={`Checklist for ${d.officeType} · ${d.country}`} pad>
          <p className="t-small c-secondary" style={{ marginBottom: 8 }}>{d.firstName || 'The employee'} sees these items as tasks after the first sign-in.</p>
          <div className="row wrap" style={{ gap: 6 }}>{docs.map(r => <span key={r.item} className="badge badge-neutral"><Icon name="description" size={14} />{r.item}</span>)}</div>
        </Card>
        <Card pad>
          <Toggle label={`Send invite to ${d.email}`} checked={invite} onChange={ev => setInvite(ev.target.checked)} />
          {invite && <Alert tone="info" title="Invite e-mail">Sign-in link via Microsoft 365, the checklist and a short welcome from HR.</Alert>}
        </Card>
        <div className="row end"><Button icon="arrow_back" onClick={() => setStep(1)}>Back</Button><Button variant="primary" icon="person_add" onClick={create}>Add {d.firstName || 'employee'}</Button></div>
      </>}
    </div>
  )
}
