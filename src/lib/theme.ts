/**
 * Colour theme: light / dark / follow the OS. Stored per browser; applied as <html data-theme="…">.
 * One shared store, so the desktop header toggle and the Settings card stay in sync.
 */
import { useSyncExternalStore } from 'react'

export type ThemePref = 'light' | 'dark' | 'system'
const KEY = 'icit-theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

export const readTheme = (): ThemePref => {
  try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'system' ? v : 'light' } catch { return 'light' }
}
const isDark = (pref: ThemePref) => pref === 'dark' || (pref === 'system' && media().matches)
export const applyTheme = (pref: ThemePref) => { document.documentElement.dataset.theme = isDark(pref) ? 'dark' : 'light' }

let current: ThemePref = readTheme()
export function setTheme(pref: ThemePref) {
  current = pref
  try { localStorage.setItem(KEY, pref) } catch { /* ignore */ }
  applyTheme(pref)
  listeners.forEach(l => l())
}
// "System" follows OS changes live.
if (typeof window !== 'undefined') media().addEventListener('change', () => { if (current === 'system') { applyTheme('system'); listeners.forEach(l => l()) } })

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/** Saved preference + whether dark is showing right now. */
export function useTheme() {
  const pref = useSyncExternalStore(subscribe, () => current)
  const dark = useSyncExternalStore(subscribe, () => isDark(current))
  return { pref, dark, setTheme, toggle: () => setTheme(dark ? 'light' : 'dark') }
}
