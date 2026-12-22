/** Settings → Roles & access. A role = a name + the portal sections it opens. An employee has one role or none. */
import { useState } from 'react'
import { usePortal } from '../../store/PortalStore'
import type { PortalRole, Section } from '../../types'
import { fullName, initials, SECTIONS, sectionNames } from '../../lib/selectors'
import { Avatar, Badge, Button, Empty, Icon, IconButton } from '../../components/ui/basics'
import { Checkbox, SelectField, TextField } from '../../components/ui/forms'
import { MoreMenu } from '../../components/ui/navigation'
import { Dialog, Drawer } from '../../components/ui/overlays'
import { ConfirmDialog } from '../shared/dialogs'
import { useSession } from '../../lib/session'

const people = (n: number) => `${n} employee${n === 1 ? '' : 's'}`

export function Roles() {
  const { state, actions } = usePortal()
  const [create, setCreate] = useState(false)
  const [edit, setEdit] = useState<PortalRole | null>(null)
  const [del, setDel] = useState<PortalRole | null>(null)
  const members = (r: PortalRole) => state.employees.filter(e => e.status === 'active' && e.roleId === r.id)
  return (
    <>
      <div className="row wrap between">
        <span className="t-small c-secondary">A role opens sections of the HR admin area. Employees without a role see only My space.</span>
        <Button variant="primary" icon="add" onClick={() => setCreate(true)}>Create role</Button>
      </div>
      <section className="card">
        {state.roles.map(r => {
          const m = members(r)
          return (
            <div key={r.id} className="list-row clickable" onClick={() => setEdit(r)}>
              <div className="file-tile brand"><Icon name={r.system ? 'admin_panel_settings' : 'badge'} /></div>
              <div className="grow col" style={{ gap: 2, minWidth: 0 }}><span className="t-small-m truncate">{r.name}</span><span className="t-caption c-secondary">{sectionNames(r)}</span></div>
              <span className="avatar-stack hide-mobile">{m.slice(0, 4).map(e => <span key={e.id} title={fullName(e)}><Avatar text={initials(e)} size={28} /></span>)}</span>
              <Badge>{people(m.length)}</Badge>
              <span onClick={ev => ev.stopPropagation()}><MoreMenu items={[{ label: 'Edit role', icon: 'edit', onClick: () => setEdit(r) }, ...(r.system ? [] : ['-' as const, { label: 'Delete', icon: 'delete', danger: true, onClick: () => setDel(r) }])]} /></span>
            </div>
          )
        })}
      </section>
      <p className="t-caption c-tertiary">Settings are open to the Administrator role only. Approving vacation and profile changes is a separate permission and does not depend on the role.</p>
      {create && <CreateRoleDialog onClose={() => setCreate(false)} />}
      {edit && <RoleDrawer role={edit} onClose={() => setEdit(null)} />}
      {del && <ConfirmDialog title={`Delete role “${del.name}”?`} text={members(del).length ? `${people(members(del).length)} will lose this access and keep only My space.` : 'Nobody has this role now.'} confirm="Delete" danger icon="delete" onClose={() => setDel(null)} onConfirm={() => actions.deleteRole(del.id)} />}
    </>
  )
}

/** Name and section checkboxes, shared by "Create role" and "Edit role". */
function useRoleForm(role?: PortalRole) {
  const { state } = usePortal()
  const [name, setName] = useState(role?.name ?? '')
  const [sections, setSections] = useState<Section[]>(role?.sections ?? [])
  const taken = state.roles.some(r => r.id !== role?.id && r.name.trim().toLowerCase() === name.trim().toLowerCase())
  const fields = (
    <>
      <TextField label="Role name *" value={name} onChange={ev => setName(ev.target.value)} placeholder="e.g. Office manager" autoFocus={!role} state={taken ? 'error' : 'default'} help={taken ? 'A role with this name already exists' : undefined} />
      <div className="col" style={{ gap: 10 }}>
        <span className="field-label">Access to sections *</span>
        {SECTIONS.map(s => <Checkbox key={s.id} label={s.label} checked={sections.includes(s.id)} disabled={role?.system}
          onChange={ev => setSections(x => SECTIONS.map(o => o.id).filter(o => (o === s.id ? ev.target.checked : x.includes(o))))} />)}
        {role?.system && <span className="t-caption c-secondary">Administrator always has all sections and Settings, so the portal can’t be left without access.</span>}
      </div>
    </>
  )
  return { name: name.trim(), sections, fields, valid: !!name.trim() && !taken && sections.length > 0 }
}

function CreateRoleDialog({ onClose }: { onClose: () => void }) {
  const { actions } = usePortal()
  const f = useRoleForm()
  return (
    <Dialog title="Create role" onClose={onClose} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!f.valid} onClick={() => { actions.saveRole({ name: f.name, sections: f.sections }); onClose() }}>Create role</Button></>}>
      {f.fields}
    </Dialog>
  )
}

/** Edit the role and decide who has it. Nothing is saved until "Save changes". */
function RoleDrawer({ role, onClose }: { role: PortalRole; onClose: () => void }) {
  const { state, actions } = usePortal()
  const { userId } = useSession()
  const f = useRoleForm(role)
  const active = state.employees.filter(e => e.status === 'active')
  const [ids, setIds] = useState(active.filter(e => e.roleId === role.id).map(e => e.id))
  const roleName = (id?: string) => state.roles.find(r => r.id === id)?.name
  // Your own role can't be changed by you: otherwise the last administrator could lock everybody out.
  const free = active.filter(e => !ids.includes(e.id) && (e.id !== userId || e.roleId === role.id)).sort((a, b) => fullName(a).localeCompare(fullName(b)))
  return (
    <Drawer title="Edit role" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" disabled={!f.valid} onClick={() => { actions.saveRole({ id: role.id, name: f.name, sections: f.sections }, ids); onClose() }}>Save changes</Button></>}>
      {f.fields}
      <div className="col" style={{ gap: 10 }}>
        <span className="field-label">Employees with this role · {ids.length}</span>
        <SelectField aria-label="Add an employee" value="" onChange={ev => ev.target.value && setIds(x => [...x, ev.target.value])}
          options={[{ value: '', label: 'Add an employee…' }, ...free.map(e => ({ value: e.id, label: e.roleId && e.roleId !== role.id ? `${fullName(e)} (now ${roleName(e.roleId)})` : fullName(e) }))]} />
        <div className="card">
          {ids.map(id => {
            const e = active.find(x => x.id === id)!
            const from = e.roleId && e.roleId !== role.id ? roleName(e.roleId) : undefined
            return (
              <div key={id} className="list-row">
                <Avatar text={initials(e)} />
                <div className="grow col" style={{ gap: 0, minWidth: 0 }}><span className="t-small-m truncate">{fullName(e)}{id === userId ? ' (you)' : ''}</span><span className="t-caption c-secondary truncate">{from ? `Replaces the role ${from}` : e.position}</span></div>
                {id !== userId && <IconButton icon="close" label={`Remove ${fullName(e)} from this role`} plain onClick={() => setIds(x => x.filter(y => y !== id))} />}
              </div>
            )
          })}
          {!ids.length && <Empty icon="group" title="Nobody has this role yet" text="Add employees with the list above." />}
        </div>
      </div>
    </Drawer>
  )
}
