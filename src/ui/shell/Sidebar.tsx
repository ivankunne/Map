import { X } from 'lucide-react'
import { useEffect } from 'react'
import { NAV_ITEMS } from '../../navigation'
import { useAppStore } from '../../store/appStore'
import styles from './Sidebar.module.css'

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const view = useAppStore((s) => s.view)
  const setView = useAppStore((s) => s.setView)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <>
      {open && <div className={styles.scrim} onClick={onClose} aria-hidden="true" />}
      <nav className={styles.sidebar} data-open={open || undefined} aria-label="Primary">
        <div className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M4 16.5V8l8-4 8 4v8.5L12 20.5z" />
              <path d="M4 8l8 4 8-4M12 12v8.5" />
            </svg>
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>IT Infrastructure</span>
            <span className={styles.brandSub}>Asset map</span>
          </span>
          <button className={`icon-btn ${styles.close}`} onClick={onClose} aria-label="Close navigation">
            <X />
          </button>
        </div>

        <ul className={styles.list}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = view === item.id
            return (
              <li key={item.id}>
                <a
                  href={`#/${item.id}`}
                  className={styles.item}
                  aria-current={active ? 'page' : undefined}
                  title={item.label}
                  onClick={(e) => {
                    e.preventDefault()
                    setView(item.id)
                    onClose()
                  }}
                >
                  <Icon aria-hidden="true" strokeWidth={1.75} />
                  <span className={styles.label}>{item.label}</span>
                  {item.planned && <span className={styles.tag}>Planned</span>}
                </a>
              </li>
            )
          })}
        </ul>

        <div className={styles.footer}>
          <span className={styles.sourceDot} aria-hidden="true" />
          <span className={styles.footerText}>
            Data source
            <strong>Demo dataset</strong>
          </span>
        </div>
      </nav>
    </>
  )
}
