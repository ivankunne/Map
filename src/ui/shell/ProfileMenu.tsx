import { Monitor, Moon, Settings, Sun } from 'lucide-react'
import { useAppStore, type ThemePreference } from '../../store/appStore'
import { usePopover } from '../common/usePopover'
import styles from './ProfileMenu.module.css'

const DEMO_USER = { name: 'Alex Morgan', role: 'IT Administrator', initials: 'AM' }

const THEMES: { id: ThemePreference; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
]

export function ProfileMenu() {
  const { open, toggle, setOpen, ref } = usePopover()
  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)
  const setView = useAppStore((s) => s.setView)

  return (
    <div className={styles.root} ref={ref}>
      <button className={styles.avatarBtn} aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
        <span className={styles.avatar}>{DEMO_USER.initials}</span>
      </button>
      {open && (
        <div className={`menu ${styles.menu}`} role="menu">
          <div className={styles.who}>
            <span className={styles.avatar} aria-hidden="true">
              {DEMO_USER.initials}
            </span>
            <span className={styles.whoText}>
              <strong>{DEMO_USER.name}</strong>
              <span>{DEMO_USER.role} · demo account</span>
            </span>
          </div>
          <div className="menu-divider" />
          <div className="menu-label">Theme</div>
          <div className={styles.themes}>
            <div className="segmented" role="radiogroup" aria-label="Theme" data-size="sm">
              {THEMES.map((t) => (
                <button key={t.id} role="radio" aria-checked={theme === t.id} onClick={() => setTheme(t.id)}>
                  <t.icon aria-hidden="true" />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="menu-divider" />
          <button
            className="menu-item"
            role="menuitem"
            onClick={() => {
              setView('settings')
              setOpen(false)
            }}
          >
            <Settings />
            Settings
          </button>
        </div>
      )}
    </div>
  )
}
