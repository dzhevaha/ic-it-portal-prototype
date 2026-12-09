/** Colour theme: light / dark / follow the OS. Stored per browser; applied as <html data-theme="…">. */
import { useEffect, useState } from 'react'

export type ThemePref = 'light' | 'dark' | 'system'
const KEY = 'icit-theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

export const readTheme = (): ThemePref => {
  try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'system' ? v : 'light' } catch { return 'light' }
}
export const applyTheme = (pref: ThemePref) => {
  const dark = pref === 'dark' || (pref === 'system' && media().matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

/** Current preference + setter; keeps "system" in sync with OS changes. */
export function useTheme() {
  const [pref, setPref] = useState<ThemePref>(readTheme)
  useEffect(() => {
    applyTheme(pref)
    try { localStorage.setItem(KEY, pref) } catch { /* ignore */ }
    if (pref !== 'system') return
    const m = media(), on = () => applyTheme('system')
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [pref])
  return [pref, setPref] as const
}
