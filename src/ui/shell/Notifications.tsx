import { Bell } from 'lucide-react'
import { useMemo, useState } from 'react'
import { repository } from '../../data/repository'
import { STATUS_LABEL } from '../../domain/meta'
import { useAppStore } from '../../store/appStore'
import { CategoryIcon } from '../common/icons'
import { StatusDot } from '../common/Status'
import { usePopover } from '../common/usePopover'
import styles from './Notifications.module.css'

const SEVERITY = { offline: 0, warning: 1, unknown: 2, online: 3 } as const

/** Alerts derived from device health: deployed devices that are offline or reporting a warning. */
export function Notifications() {
  const { open, toggle, setOpen, ref } = usePopover()
  const selectDevice = useAppStore((s) => s.selectDevice)
  const [seen, setSeen] = useState<Set<string>>(() => new Set())

  const alerts = useMemo(
    () =>
      repository
        .devices()
        .filter((d) => d.lifecycle === 'deployed' && (d.status === 'offline' || d.status === 'warning'))
        .sort((a, b) => SEVERITY[a.status] - SEVERITY[b.status] || a.name.localeCompare(b.name)),
    [],
  )
  const unread = alerts.filter((a) => !seen.has(a.id)).length

  return (
    <div className={styles.root} ref={ref}>
      <button
        className="icon-btn"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
      >
        <Bell />
        {unread > 0 && <span className={styles.badge}>{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div className={`menu ${styles.menu}`} role="dialog" aria-label="Notifications">
          <div className={styles.header}>
            <span className={styles.title}>Alerts</span>
            <button className="btn" data-variant="ghost" data-size="sm" disabled={unread === 0} onClick={() => setSeen(new Set(alerts.map((a) => a.id)))}>
              Mark all as read
            </button>
          </div>
          <ul className={styles.list}>
            {alerts.map((d) => {
              const room = repository.room(d.roomId)!
              const floor = repository.floor(room.floorId)!
              return (
                <li key={d.id}>
                  <button
                    className={styles.item}
                    data-unread={!seen.has(d.id) || undefined}
                    onClick={() => {
                      setSeen((s) => new Set(s).add(d.id))
                      selectDevice(d.id, { focus: true, navigate: true })
                      setOpen(false)
                    }}
                  >
                    <span className={styles.icon} data-tone={d.status}>
                      <CategoryIcon category={d.category} />
                    </span>
                    <span className={styles.body}>
                      <span className={styles.line}>
                        <span className="mono">{d.name}</span>
                        <span className={styles.status}>
                          <StatusDot status={d.status} /> {STATUS_LABEL[d.status]}
                        </span>
                      </span>
                      <span className={styles.note}>{d.notes}</span>
                      <span className={styles.where}>
                        {room.name} · {floor.name}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
