/** Base components of the design system (Figma page "Components" → Base). */
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function Icon({ name, size, color, className = '' }: { name: string; size?: number; color?: string; className?: string }) {
  return <span className={`icon ${className}`} style={{ fontSize: size, color }} aria-hidden>{name}</span>
}

type ButtonStyle = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent'
export function Button({ variant = 'secondary', size = 'm', icon, block, children, className = '', ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonStyle; size?: 'm' | 's'; icon?: string; block?: boolean }) {
  return (
    <button type="button" className={`btn btn-${variant} ${size === 's' ? 'btn-s' : ''} ${block ? 'btn-block' : ''} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}{children}
    </button>
  )
}

export function IconButton({ icon, label, plain, danger, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: string; label: string; plain?: boolean; danger?: boolean }) {
  return <button type="button" aria-label={label} title={label} className={`icon-btn ${plain ? 'plain' : ''} ${danger ? 'danger' : ''} ${className}`} {...rest}><Icon name={icon} /></button>
}

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'accent' | 'solid'
export function Badge({ tone = 'neutral', dot, children }: { tone?: Tone | string; dot?: boolean; children: ReactNode }) {
  return <span className={`badge badge-${tone} ${dot ? 'badge-dot' : ''}`}>{children}</span>
}

export function Count({ n }: { n: number }) { return n > 0 ? <span className="count">{n}</span> : null }

/** Avatar with initials; `progress` (0–100) draws the "profile completeness" ring from the brief. */
export function Avatar({ text, size = 32, progress }: { text: string; size?: number; progress?: number }) {
  const av = <span className="avatar" style={{ width: size, height: size, fontSize: Math.max(11, size * 0.3) }}>{text}</span>
  if (progress === undefined) return av
  const r = size / 2 + 2, c = 2 * Math.PI * r, w = size + 8
  return (
    <span className="avatar-ring" title={`Profile ${progress}% complete`}>
      {av}
      <svg width={w} height={w} viewBox={`0 0 ${w} ${w}`}>
        <circle cx={w / 2} cy={w / 2} r={r} fill="none" stroke="var(--color-bg-muted)" strokeWidth={size > 60 ? 6 : 3} />
        <circle cx={w / 2} cy={w / 2} r={r} fill="none" stroke={progress >= 100 ? 'var(--color-bg-success)' : 'var(--color-bg-accent)'} strokeWidth={size > 60 ? 6 : 3}
          strokeDasharray={`${(c * progress) / 100} ${c}`} transform={`rotate(-90 ${w / 2} ${w / 2})`} strokeLinecap="round" />
      </svg>
    </span>
  )
}

export function Card({ title, action, children, className = '', pad }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`card ${className}`}>
      {title && <div className="card-head"><h3 className="t-h3">{title}</h3>{action}</div>}
      <div className={pad ? 'card-pad' : ''}>{children}</div>
    </section>
  )
}

export function Alert({ tone = 'accent', title, children, action, icon }: { tone?: 'accent' | 'info' | 'danger' | 'success'; title: ReactNode; children?: ReactNode; action?: ReactNode; icon?: string }) {
  return (
    <div className={`alert alert-${tone}`} role="status">
      <Icon name={icon ?? (tone === 'info' ? 'info' : tone === 'success' ? 'check_circle' : 'error')} />
      <div className="grow col gap-4"><div className="t-body-m">{title}</div>{children && <div className="t-small c-secondary">{children}</div>}</div>
      {action}
    </div>
  )
}

/** Placeholder for post photos (no real images in the prototype). */
export function Photo({ color = 'blue', height = 200, count, onClick }: { color?: string; height?: number; count?: number; onClick?: () => void }) {
  return (
    <div className={`ph ${color}`} style={{ height, cursor: onClick ? 'pointer' : undefined }} onClick={onClick}>
      <Icon name="image" />
      {count !== undefined && <span className="badge" style={{ position: 'absolute', left: 8, bottom: 8, zIndex: 2, background: 'rgba(0,0,0,.6)', color: '#fff' }}><Icon name="photo_library" size={14} color="#fff" />{count}</span>}
    </div>
  )
}

export function Empty({ icon = 'inbox', title, text }: { icon?: string; title: string; text?: string }) {
  return (
    <div className="col" style={{ alignItems: 'center', padding: '40px 16px', textAlign: 'center' }}>
      <Icon name={icon} size={32} color="var(--color-icon-tertiary)" />
      <div className="t-body-m">{title}</div>
      {text && <div className="t-small c-secondary">{text}</div>}
    </div>
  )
}
