/** IT Assets: company equipment, the table used in admin and in profiles, and the add / edit dialog. */
import { useState } from 'react'
import { usePortal } from '../../store/PortalStore'
import type { Asset, AssetType } from '../../types'
import { ASSET_TYPES } from '../../data/seed'
import { fullName, initials } from '../../lib/selectors'
import { dmy, today } from '../../lib/date'
import { Avatar, Button, Icon } from '../../components/ui/basics'
import { SelectField, TextField } from '../../components/ui/forms'
import { MoreMenu, type MenuItemDef } from '../../components/ui/navigation'
import { Dialog } from '../../components/ui/overlays'
import { useIsMobile } from '../../lib/session'

export const ASSET_ICON: Record<AssetType, string> = {
  Laptop: 'laptop_mac', PC: 'desktop_windows', Mouse: 'mouse', Keyboard: 'keyboard', Monitor: 'monitor', Server: 'dns',
  'Mobile Phone': 'smartphone', 'Backup Station': 'backup', 'Portable Power Station': 'battery_charging_full',
}

/** Device Type · Model · Price · Purchase Date (· Assigned To in admin). In profiles the last column is hidden. */
export function AssetTable({ assets, assignee, menu, onOpen }: { assets: Asset[]; assignee?: boolean; menu?: (a: Asset) => (MenuItemDef | '-')[]; onOpen?: (a: Asset) => void }) {
  const { state } = usePortal()
  const mobile = useIsMobile()
  const who = (id?: string) => state.employees.find(e => e.id === id)
  if (mobile) return <>{assets.map(a => {
    const p = who(a.assignedTo)
    return (
      <div key={a.id} className={`list-row ${onOpen ? 'clickable' : ''}`} onClick={() => onOpen?.(a)}>
        <div className="file-tile brand"><Icon name={ASSET_ICON[a.type]} /></div>
        <div className="grow col" style={{ gap: 2, minWidth: 0 }}>
          <span className="t-small-m truncate">{a.model}</span>
          <span className="t-caption c-secondary truncate">{a.type} · {a.price} · {dmy(a.purchaseDate)}</span>
          {assignee && <span className="t-caption c-tertiary truncate">{p ? fullName(p) : 'Not assigned'}</span>}
        </div>
        {menu && <span onClick={ev => ev.stopPropagation()}><MoreMenu items={menu(a)} /></span>}
      </div>
    )
  })}</>
  return (
    <div className="table-wrap"><table className="table">
      <thead><tr className="t-label c-tertiary"><th>Device type</th><th>Model</th><th>Price</th><th>Purchase date</th>{assignee && <th>Assigned to</th>}{menu && <th style={{ width: 40 }} />}</tr></thead>
      <tbody>{assets.map(a => {
        const p = who(a.assignedTo)
        return (
          <tr key={a.id} className={onOpen ? 'clickable' : undefined} onClick={() => onOpen?.(a)}>
            <td><div className="row"><span className="file-tile brand" style={{ width: 32, height: 32 }}><Icon name={ASSET_ICON[a.type]} size={18} /></span><span className="t-small-m">{a.type}</span></div></td>
            <td className="t-small">{a.model}</td>
            <td className="t-small" style={{ whiteSpace: 'nowrap' }}>{a.price}</td>
            <td className="t-mono">{dmy(a.purchaseDate)}</td>
            {assignee && <td>{p ? <div className="row"><Avatar text={initials(p)} size={28} /><span className="t-small">{fullName(p)}</span></div> : <span className="t-small c-tertiary">Not assigned</span>}</td>}
            {menu && <td onClick={ev => ev.stopPropagation()}><MoreMenu items={menu(a)} /></td>}
          </tr>
        )
      })}</tbody>
    </table></div>
  )
}

/** Add or edit an asset. From an employee page the employee is fixed and the Assigned To field is hidden. */
export function AssetDialog({ asset, employeeId, onClose }: { asset?: Asset; employeeId?: string; onClose: () => void }) {
  const { state, actions } = usePortal()
  const [type, setType] = useState<AssetType>(asset?.type ?? 'Laptop')
  const [model, setModel] = useState(asset?.model ?? '')
  const [price, setPrice] = useState(asset?.price ?? '')
  const [date, setDate] = useState(asset?.purchaseDate ?? today())
  const [to, setTo] = useState(asset?.assignedTo ?? employeeId ?? '')
  const people = state.employees.filter(e => e.status === 'active').sort((a, b) => fullName(a).localeCompare(fullName(b)))
  const save = () => { actions.saveAsset({ id: asset?.id, type, model: model.trim(), price: price.trim(), purchaseDate: date, assignedTo: to || undefined }); onClose() }
  return (
    <Dialog title={asset ? 'Edit asset' : 'Add asset'} onClose={onClose} width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={asset ? 'check' : 'add'} disabled={!model.trim()} onClick={save}>{asset ? 'Save' : 'Add asset'}</Button></>}>
      <SelectField label="Device type" value={type} onChange={ev => setType(ev.target.value as AssetType)} options={[...ASSET_TYPES]} />
      <TextField label="Model *" value={model} onChange={ev => setModel(ev.target.value)} placeholder="e.g. Lenovo ThinkPad T14 Gen 4" autoFocus />
      <div className="form-grid two">
        <TextField label="Price" value={price} onChange={ev => setPrice(ev.target.value)} placeholder="e.g. 1 349 €" />
        <TextField label="Purchase date" type="date" value={date} onChange={ev => setDate(ev.target.value)} />
      </div>
      {!employeeId && <SelectField label="Assigned to" value={to} onChange={ev => setTo(ev.target.value)} options={[{ value: '', label: 'Not assigned' }, ...people.map(p => ({ value: p.id, label: fullName(p) }))]} />}
    </Dialog>
  )
}
