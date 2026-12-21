/** Admin: IT Assets — what company equipment each employee has. */
import { useMemo, useState } from 'react'
import { usePortal } from '../../store/PortalStore'
import type { Asset } from '../../types'
import { ASSET_TYPES } from '../../data/seed'
import { fullName } from '../../lib/selectors'
import { Button, Empty } from '../../components/ui/basics'
import { SearchInput } from '../../components/ui/forms'
import { FilterChip } from '../../components/ui/navigation'
import { ConfirmDialog } from '../shared/dialogs'
import { PageHeader } from '../shared/parts'
import { AssetDialog, AssetTable } from '../shared/assets'
import { useIsMobile } from '../../lib/session'

export function AdminAssets() {
  const { state, actions } = usePortal()
  const mobile = useIsMobile()
  const [q, setQ] = useState('')
  const [types, setTypes] = useState<string[]>([])
  const [people, setPeople] = useState<string[]>([])
  const [edit, setEdit] = useState<Asset | 'new' | null>(null)
  const [del, setDel] = useState<Asset | null>(null)
  const who = (id?: string) => state.employees.find(e => e.id === id)
  const rows = useMemo(() => state.assets
    .filter(a => !types.length || types.includes(a.type))
    .filter(a => !people.length || people.includes(a.assignedTo ?? 'none'))
    .filter(a => !q || `${a.type} ${a.model} ${fullName(who(a.assignedTo))}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.purchaseDate.localeCompare(a.purchaseDate)), [state, q, types, people]) // eslint-disable-line react-hooks/exhaustive-deps
  const holders = [...new Set(state.assets.map(a => a.assignedTo ?? 'none'))]
  const filtersOn = q || types.length || people.length
  return (
    <div className="page">
      <PageHeader title={<>IT Assets <span className="t-small c-tertiary">{state.assets.length} items</span></>} subtitle="Company equipment and who has it"
        actions={<Button variant="primary" icon="add" onClick={() => setEdit('new')}>Add asset</Button>} />
      <div className="row wrap" style={{ gap: 8 }}>
        <div style={{ width: mobile ? '100%' : 260 }}><SearchInput value={q} onChange={setQ} placeholder="Model or employee…" /></div>
        <FilterChip label="Device type" multi value={types} onChange={setTypes} options={ASSET_TYPES.map(t => ({ value: t, label: t, n: state.assets.filter(a => a.type === t).length }))} />
        <FilterChip label="Assigned to" multi value={people} onChange={setPeople} options={holders.map(id => ({ value: id, label: id === 'none' ? 'Not assigned' : fullName(who(id)), n: state.assets.filter(a => (a.assignedTo ?? 'none') === id).length })).sort((a, b) => a.label.localeCompare(b.label))} />
        <span className="grow" />
        {filtersOn ? <button className="link-btn" onClick={() => { setQ(''); setTypes([]); setPeople([]) }}>Clear filters</button> : null}
      </div>
      <section className="card">
        <AssetTable assets={rows} assignee onOpen={a => setEdit(a)} menu={a => [{ label: 'Edit', icon: 'edit', onClick: () => setEdit(a) }, '-', { label: 'Delete', icon: 'delete', danger: true, onClick: () => setDel(a) }]} />
        {!rows.length && <Empty icon="devices" title={filtersOn ? 'No assets match the filters' : 'No assets yet'} text={filtersOn ? undefined : 'Add the first device with “Add asset”.'} />}
        <div className="row t-caption c-secondary" style={{ padding: '10px 16px', borderTop: '1px solid var(--color-border-default)' }}>{rows.length} of {state.assets.length}{filtersOn ? ' · filtered' : ''}</div>
      </section>
      {edit && <AssetDialog asset={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {del && <ConfirmDialog title={`Delete ${del.model}?`} text="The device is removed from IT Assets and from the employee’s profile." confirm="Delete" danger icon="delete" onClose={() => setDel(null)} onConfirm={() => actions.deleteAsset(del.id)} />}
    </div>
  )
}
