import { Activity, Boxes, CircleAlert, Network, PcCase, Server, Unplug, type LucideIcon } from 'lucide-react'
import type { DeviceStats } from '../../domain/insights'
import type { DeviceCategory, DeviceStatus } from '../../domain/types'
import { useAppStore } from '../../store/appStore'
import { PRESETS } from './presets'
import styles from './StatCards.module.css'

const same = <T,>(a: T[], b: T[]) => a.length === b.length && a.every((v) => b.includes(v))

interface CardDef {
  id: string
  label: string
  icon: LucideIcon
  value: number
  sub: string
  tone?: 'success' | 'danger' | 'warning'
  active: boolean
  onClick: () => void
}

export function HealthBar({ stats }: { stats: DeviceStats }) {
  const total = Math.max(stats.total, 1)
  const parts: [DeviceStatus, number][] = [
    ['online', stats.online],
    ['warning', stats.warning],
    ['offline', stats.offline],
    ['unknown', stats.unknown + stats.spare],
  ]
  return (
    <span className={styles.health} role="img" aria-label={parts.map(([s, n]) => `${n} ${s}`).join(', ')}>
      {parts.map(([status, n]) =>
        n > 0 ? <span key={status} data-tone={status} style={{ flexGrow: n / total }} /> : null,
      )}
    </span>
  )
}

/**
 * Statistic cards. When `interactive`, each card toggles the matching
 * device filter, so the numbers double as quick filters for the floorplan.
 */
export function StatCards({ stats, interactive = true, detail }: { stats: DeviceStats; interactive?: boolean; detail: { desktops: number; laptops: number; storage: number; accessPoints: number; equippedRooms: number } }) {
  const filters = useAppStore((s) => s.filters)
  const setCategories = useAppStore((s) => s.setCategories)
  const setStatuses = useAppStore((s) => s.setStatuses)
  const clearFilters = useAppStore((s) => s.clearFilters)

  const toggleCategories = (preset: DeviceCategory[]) => setCategories(same(filters.categories, preset) ? [] : preset)
  const toggleStatuses = (preset: DeviceStatus[]) => setStatuses(same(filters.statuses, preset) ? [] : preset)
  const deployed = stats.total - stats.spare
  const availability = deployed ? Math.round((stats.online / deployed) * 1000) / 10 : 0

  const cards: CardDef[] = [
    { id: 'total', label: 'Total devices', icon: Boxes, value: stats.total, sub: `${detail.equippedRooms} rooms · ${stats.spare} in stock`, active: false, onClick: clearFilters },
    { id: 'computers', label: 'Computers', icon: PcCase, value: stats.computers, sub: `${detail.desktops} desktops · ${detail.laptops} laptops`, active: same(filters.categories, PRESETS.computers), onClick: () => toggleCategories(PRESETS.computers) },
    { id: 'servers', label: 'Servers', icon: Server, value: stats.servers, sub: `incl. ${detail.storage} storage arrays`, active: same(filters.categories, PRESETS.servers), onClick: () => toggleCategories(PRESETS.servers) },
    { id: 'network', label: 'Network', icon: Network, value: stats.network, sub: `${detail.accessPoints} access points`, active: same(filters.categories, PRESETS.network), onClick: () => toggleCategories(PRESETS.network) },
    { id: 'online', label: 'Online', icon: Activity, value: stats.online, sub: `${availability}% available`, tone: 'success', active: same(filters.statuses, PRESETS.online), onClick: () => toggleStatuses(PRESETS.online) },
    { id: 'offline', label: 'Offline', icon: Unplug, value: stats.offline, sub: stats.offline ? 'Unreachable now' : 'All reachable', tone: 'danger', active: same(filters.statuses, PRESETS.offline), onClick: () => toggleStatuses(PRESETS.offline) },
    { id: 'attention', label: 'Needs attention', icon: CircleAlert, value: stats.attention, sub: `${stats.warning} warning · ${stats.unknown} silent`, tone: 'warning', active: same(filters.statuses, PRESETS.attention), onClick: () => toggleStatuses(PRESETS.attention) },
  ]

  return (
    <ul className={styles.cards} aria-label="Device statistics">
      {cards.map((c) => {
        const content = (
          <>
            <span className={styles.top}>
              <span className={styles.label}>{c.label}</span>
              <c.icon className={styles.icon} aria-hidden="true" strokeWidth={1.75} />
            </span>
            <span className={styles.value} data-tone={c.value > 0 ? c.tone : undefined}>
              {c.value.toLocaleString('en-GB')}
            </span>
            {c.id === 'total' ? <HealthBar stats={stats} /> : <span className={styles.sub}>{c.sub}</span>}
          </>
        )
        return (
          <li key={c.id}>
            {interactive ? (
              <button
                className={styles.card}
                aria-pressed={c.id === 'total' ? undefined : c.active}
                onClick={c.onClick}
                title={c.id === 'total' ? 'Show all devices' : `Filter: ${c.label.toLowerCase()}`}
              >
                {content}
              </button>
            ) : (
              <div className={styles.card}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
