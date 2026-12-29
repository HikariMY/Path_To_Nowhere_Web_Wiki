import { useTheme, type Theme } from '../../contexts/ThemeContext'

const THEMES: readonly { id: Theme; label: string }[] = [
  { id: 'original', label: 'Slash' },
  { id: 'duck', label: 'Duck' },
]

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="skin" role="group" aria-label="ธีม">
      {THEMES.map(t => (
        <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>{t.label}</button>
      ))}
    </div>
  )
}
