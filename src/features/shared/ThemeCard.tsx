import { Card } from '../../components/ui/basics'
import { Segment } from '../../components/ui/navigation'
import { useTheme, type ThemePref } from '../../lib/theme'

/** Appearance setting for mobile (employee Settings, HR Settings → Appearance). On desktop the theme is switched from the header. */
export function ThemeCard() {
  const { pref, setTheme } = useTheme()
  return (
    <Card title="Appearance" pad>
      <div className="col" style={{ gap: 8 }}>
        <span className="t-small-m">Theme</span>
        <Segment<ThemePref> value={pref} onChange={setTheme} items={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]} />
        <span className="t-caption c-secondary">“System” follows your device setting. Saved in this browser.</span>
      </div>
    </Card>
  )
}
