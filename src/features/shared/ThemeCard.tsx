import { Card } from '../../components/ui/basics'
import { Segment } from '../../components/ui/navigation'
import { useTheme, type ThemePref } from '../../lib/theme'

/** Appearance setting, shown in employee Settings and in HR Settings → Appearance. */
export function ThemeCard() {
  const [pref, setPref] = useTheme()
  return (
    <Card title="Appearance" pad>
      <div className="col" style={{ gap: 8 }}>
        <span className="t-small-m">Theme</span>
        <Segment<ThemePref> value={pref} onChange={setPref} items={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]} />
        <span className="t-caption c-secondary">“System” follows your device setting. Saved in this browser.</span>
      </div>
    </Card>
  )
}
