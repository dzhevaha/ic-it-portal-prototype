/** Form controls (Figma: Field with states Default / Focus / Error / Missing / Disabled, Checkbox, Radio, Toggle). */
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { Icon } from './basics'

interface FieldShell { label?: ReactNode; help?: ReactNode; state?: 'default' | 'missing' | 'error'; className?: string }
function Shell({ label, help, state = 'default', className = '', children }: FieldShell & { children: ReactNode }) {
  return (
    <label className={`field ${state !== 'default' ? state : ''} ${className}`}>
      {label && <span className="field-label">{label}</span>}
      {children}
      {help && <span className="field-help">{state !== 'default' && <Icon name="error" />}{help}</span>}
    </label>
  )
}

export function TextField({ label, help, state, className, ...rest }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  return <Shell {...{ label, help, state, className }}><input className="control" {...rest} /></Shell>
}

export function SelectField({ label, help, state, className, options, ...rest }: FieldShell & SelectHTMLAttributes<HTMLSelectElement> & { options: (string | { value: string; label: string })[] }) {
  return (
    <Shell {...{ label, help, state, className }}>
      <select className="control" {...rest}>
        {options.map(o => typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Shell>
  )
}

export function TextArea({ label, help, state, className, ...rest }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <Shell {...{ label, help, state, className }}><textarea className="control" {...rest} /></Shell>
}

export function Checkbox({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) {
  return <label className="check"><input type="checkbox" {...rest} />{label}</label>
}
export function Radio({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) {
  return <label className="check"><input type="radio" {...rest} />{label}</label>
}
export function Toggle({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) {
  return <label className="toggle"><input type="checkbox" role="switch" {...rest} />{label}</label>
}

export function SearchInput({ value, onChange, placeholder, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  return (
    <div className="search-box">
      <Icon name="search" />
      <input className="control" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} />
    </div>
  )
}
