/** Tabs, segmented control, filter chips, popovers and menus. */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Count, Icon } from './basics'

export function Tabs<T extends string>({ items, value, onChange }: { items: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  // Keep the active tab visible when the tab bar scrolls horizontally (mobile).
  useEffect(() => { ref.current?.querySelector<HTMLElement>('.tab.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [value])
  return (
    <div className="tabs" role="tablist" ref={ref}>
      {items.map(i => (
        <button key={i.value} role="tab" aria-selected={i.value === value} className={`tab ${i.value === value ? 'on' : ''}`} onClick={() => onChange(i.value)}>
          {i.label}{i.count !== undefined && <Count n={i.count} />}
        </button>
      ))}
    </div>
  )
}

export function Segment<T extends string>({ items, value, onChange, block }: { items: { value: T; label: string; n?: number }[]; value: T; onChange: (v: T) => void; block?: boolean }) {
  return (
    <div className={`segment ${block ? 'block' : ''}`} role="radiogroup">
      {items.map(i => (
        <button key={i.value} role="radio" aria-checked={i.value === value} className={i.value === value ? 'on' : ''} onClick={() => onChange(i.value)}>
          {i.label}{i.n !== undefined && <span className="n">{i.n}</span>}
        </button>
      ))}
    </div>
  )
}

/** Closes on outside click / Escape. Use for menus, dropdown filters and popovers. */
export function Popover({ trigger, children, align = 'left', direction = 'down', width }: {
  trigger: (open: boolean, toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; direction?: 'down' | 'up'; width?: number
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div className="pop-anchor" ref={ref}>
      {trigger(open, () => setOpen(o => !o))}
      {open && <div className={`popover ${align === 'right' ? 'right' : ''} ${direction}`} style={{ width }}>{children(() => setOpen(false))}</div>}
    </div>
  )
}

export interface MenuItemDef { label: string; icon?: string; danger?: boolean; checked?: boolean; onClick: () => void }
export function Menu({ items, title, onClose }: { items: (MenuItemDef | '-')[]; title?: string; onClose: () => void }) {
  return (
    <div role="menu">
      {title && <div className="menu-title t-label c-tertiary">{title}</div>}
      {items.map((it, i) => it === '-'
        ? <div key={i} className="menu-sep" />
        : <button key={i} role="menuitem" className={`menu-item ${it.danger ? 'danger' : ''}`} onClick={() => { onClose(); it.onClick() }}>
            {it.icon && <Icon name={it.icon} />}{it.label}{it.checked && <Icon name="check" className="check-mark" />}
          </button>)}
    </div>
  )
}

/** "⋮" button with a menu. */
export function MoreMenu({ items, label = 'More actions', icon = 'more_vert' }: { items: (MenuItemDef | '-')[]; label?: string; icon?: string }) {
  return (
    <Popover align="right" trigger={(_, toggle) => <button className="icon-btn plain" aria-label={label} title={label} onClick={e => { e.stopPropagation(); toggle() }}><Icon name={icon} /></button>}>
      {close => <Menu items={items} onClose={close} />}
    </Popover>
  )
}

/** Filter chip with a dropdown of options (single or multi select). */
export function FilterChip({ label, options, value, onChange, multi }: {
  label: string; options: { value: string; label: string; n?: number }[]; value: string[]; onChange: (v: string[]) => void; multi?: boolean
}) {
  const active = value.length > 0
  const summary = active ? (value.length === 1 ? options.find(o => o.value === value[0])?.label : `${value.length} selected`) : ''
  return (
    <Popover width={260} trigger={(_, toggle) => (
      <button className={`chip ${active ? 'on' : ''}`} onClick={toggle}>{label}{active && `: ${summary}`}<Icon name="expand_more" /></button>
    )}>
      {close => (
        <div className="col" style={{ gap: 2 }}>
          {options.map(o => {
            const on = value.includes(o.value)
            return (
              <button key={o.value} className="menu-item" onClick={() => {
                if (multi) onChange(on ? value.filter(v => v !== o.value) : [...value, o.value])
                else { onChange(on ? [] : [o.value]); close() }
              }}>
                {multi && <input type="checkbox" readOnly checked={on} style={{ pointerEvents: 'none' }} />}
                <span className="grow">{o.label}</span>
                {o.n !== undefined && <span className="t-mono c-tertiary">{o.n}</span>}
                {!multi && on && <Icon name="check" className="check-mark" />}
              </button>
            )
          })}
          {multi && <div className="row between" style={{ borderTop: '1px solid var(--color-border-default)', padding: '8px 4px 2px', marginTop: 4 }}>
            <button className="link-btn" onClick={() => onChange([])}>Clear</button>
            <button className="btn btn-primary btn-s" onClick={close}>Apply</button>
          </div>}
        </div>
      )}
    </Popover>
  )
}
