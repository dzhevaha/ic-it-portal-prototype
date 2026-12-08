import { DEMO_TODAY, holidays } from '../data/seed'
import type { Employee, ISODate } from '../types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const today = (): ISODate => DEMO_TODAY
export const nowISO = () => `${DEMO_TODAY}T${new Date().toTimeString().slice(0, 8)}`

export const parse = (d: ISODate) => { const [y, m, dd] = d.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)) }
export const toISO = (d: Date): ISODate => d.toISOString().slice(0, 10)
export const addDays = (d: ISODate, n: number) => { const x = parse(d); x.setUTCDate(x.getUTCDate() + n); return toISO(x) }
export const diffDays = (a: ISODate, b: ISODate) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000)

/** "Dec 22" */
export const short = (d: ISODate) => { const x = parse(d); return `${MONTHS[x.getUTCMonth()]} ${x.getUTCDate()}` }
/** "22.12.2026" (European format used in forms) */
export const dmy = (d?: ISODate) => { if (!d) return ''; const [y, m, dd] = d.slice(0, 10).split('-'); return `${dd}.${m}.${y}` }
/** "Dec 22 – Dec 23, 2026" */
export const range = (from: ISODate, to: ISODate, withYear = true) => {
  const y = parse(to).getUTCFullYear()
  return from === to ? `${short(from)}${withYear ? ', ' + y : ''}` : `${short(from)} – ${short(to)}${withYear ? ', ' + y : ''}`
}
export const longDay = (d: ISODate) => { const x = parse(d); return `${DAYS[x.getUTCDay()]}, ${x.getUTCDate()} ${MONTHS_LONG[x.getUTCMonth()]}` }
export const monthYear = (d: ISODate) => { const x = parse(d); return `${MONTHS_LONG[x.getUTCMonth()]} ${x.getUTCFullYear()}` }
export const weekday = (d: ISODate) => parse(d).getUTCDay()
export const isWeekend = (d: ISODate) => [0, 6].includes(weekday(d))

export const holidayName = (d: ISODate, country: Employee['country']) => holidays[country].find(h => h.date === d)?.name

/** Working days between two dates, inclusive, excluding weekends and the employee's public holidays. */
export const workingDays = (from: ISODate, to: ISODate, country: Employee['country']) => {
  let n = 0
  for (let d = from; d <= to; d = addDays(d, 1)) if (!isWeekend(d) && !holidayName(d, country)) n++
  return n
}

/** Relative "2 h ago" / "Yesterday" for notifications and comments. */
export const ago = (iso: string) => {
  const ref = new Date(`${DEMO_TODAY}T12:00:00`).getTime()
  const t = new Date(iso).getTime()
  const h = Math.round((ref - t) / 3600000)
  if (h < 1) return 'just now'
  if (h < 24 && iso.slice(0, 10) === DEMO_TODAY) return `${h} h ago`
  const d = diffDays(iso.slice(0, 10), DEMO_TODAY)
  if (d === 1) return 'Yesterday'
  if (d < 7) return `${d} days ago`
  return dmy(iso.slice(0, 10))
}
export const time = (iso: string) => iso.slice(11, 16)

/** Length of service, "3 y 10 m" (or "10 m" under a year). */
export const tenure = (from: ISODate, to: ISODate) => {
  const a = parse(from), b = parse(to)
  let m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth()
  if (b.getUTCDate() < a.getUTCDate()) m--
  m = Math.max(0, m)
  const y = Math.floor(m / 12)
  return y ? `${y} y ${m % 12} m` : `${m % 12} m`
}
