/** Dialog (bottom sheet on mobile), side drawer and toasts. */
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { usePortal } from '../../store/PortalStore'
import { Icon, IconButton } from './basics'

function useEscape(onClose: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])
}

export function Dialog({ title, subtitle, children, footer, onClose, width = 520 }: { title: ReactNode; subtitle?: ReactNode; children?: ReactNode; footer?: ReactNode; onClose: () => void; width?: number }) {
  useEscape(onClose)
  return createPortal(
    <div className="scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="dialog" role="dialog" aria-modal="true" style={{ maxWidth: width }}>
        <div className="dialog-head">
          <div className="grow col gap-4"><h2 className="t-h2">{title}</h2>{subtitle && <p className="t-small c-secondary">{subtitle}</p>}</div>
          <IconButton icon="close" label="Close" plain onClick={onClose} />
        </div>
        {children}
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </div>, document.body)
}

export function Drawer({ title, children, footer, onClose }: { title: ReactNode; children: ReactNode; footer?: ReactNode; onClose: () => void }) {
  useEscape(onClose)
  return createPortal(
    <div className="scrim drawer-scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="drawer" role="dialog" aria-modal="true">
        <div className="drawer-head"><h2 className="t-h2">{title}</h2><IconButton icon="close" label="Close" plain onClick={onClose} /></div>
        <div className="drawer-body">{children}</div>
        {footer && <div className="drawer-foot">{footer}</div>}
      </div>
    </div>, document.body)
}

export function Toasts() {
  const { toasts, dismissToast } = usePortal()
  return createPortal(
    <div className="toasts" aria-live="polite">
      {toasts.map(t => (
        <div key={t.id} className="toast">
          <Icon name="check_circle" />{t.text}
          {t.undo && <button onClick={() => { t.undo!(); dismissToast(t.id) }}>Undo</button>}
        </div>
      ))}
    </div>, document.body)
}
