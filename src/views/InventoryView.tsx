import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { repository } from '../data/repository'
import { CATEGORY_LABEL, DEVICE_STATUSES, STATUS_LABEL } from '../domain/meta'
import { warrantyState } from '../domain/insights'
import type { Device, DeviceCategory, DeviceStatus } from '../domain/types'
import { formatDate } from '../lib/format'
import { useAppStore } from '../store/appStore'
import { CategoryIcon } from '../ui/common/icons'
import { StatusBadge, StatusDot } from '../ui/common/Status'
import { PRESETS } from '../ui/dashboard/presets'
import styles from './Page.module.css'

type Preset = 'devices' | 'servers' | 'network'

const PRESET_META: Record<Preset, { title: string; lede: string; categories: DeviceCategory[] | null }> = {
  devices: { title: 'Devices', lede: 'Every registered asset in the building. Select a row to locate it on the floorplan.', categories: null },
  servers: { title: 'Servers', lede: 'Compute, storage and rack power in the server and data rooms. Select a row to see its rack position on the floorplan.', categories: [...PRESETS.servers, 'ups'] },
  network: { title: 'Network', lede: 'Firewalls, routers, switches and wireless access points.', categories: PRESETS.network },
}

type SortKey = 'name' | 'category' | 'assetTag' | 'ipAddress' | 'location' | 'status' | 'warranty'

const ipValue = (ip?: string) => (ip ? ip.split('.').reduce((acc, part) => acc * 256 + Number(part), 0) : Infinity)
const STATUS_ORDER: Record<DeviceStatus, number> = { offline: 0, warning: 1, unknown: 2, online: 3 }

export function InventoryView({ preset }: { preset: Preset }) {
  const meta = PRESET_META[preset]
  const selectDevice = useAppStore((s) => s.selectDevice)
  const buildingId = useAppStore((s) => s.buildingId)
  const [query, setQuery] = useState('')
  const [statuses, setStatuses] = useState<DeviceStatus[]>([])
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 })

  const all = useMemo(() => {
    const floorIds = new Set(repository.floors(buildingId).map((f) => f.id))
    return repository.devices().filter((d) => {
      const room = repository.room(d.roomId)!
      return floorIds.has(room.floorId) && (!meta.categories || meta.categories.includes(d.category))
    })
  }, [buildingId, meta.categories])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const location = (d: Device) => repository.room(d.roomId)!.number
    const value = (d: Device): string | number => {
      switch (sort.key) {
        case 'ipAddress':
          return ipValue(d.ipAddress)
        case 'location':
          return location(d)
        case 'status':
          return STATUS_ORDER[d.status]
        case 'warranty':
          return d.warrantyExpiration
        case 'category':
          return CATEGORY_LABEL[d.category]
        default:
          return d[sort.key]
      }
    }
    return all
      .filter((d) => statuses.length === 0 || statuses.includes(d.status))
      .filter((d) => !q || [d.name, d.assetTag, d.ipAddress, d.assignedUser, d.serialNumber, d.model].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => {
        const va = value(a)
        const vb = value(b)
        return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir
      })
  }, [all, query, statuses, sort])

  const header = (key: SortKey, label: string) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button className={styles.sortBtn} onClick={() => setSort((s) => ({ key, dir: s.key === key ? (-s.dir as 1 | -1) : 1 }))}>
        {label}
        {sort.key === key && (sort.dir === 1 ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />)}
      </button>
    </th>
  )

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.head}>
          <div className={styles.headText}>
            <span className="eyebrow">Inventory</span>
            <h1 className={styles.title}>{meta.title}</h1>
            <p className={styles.lede}>{meta.lede}</p>
          </div>
        </header>

        <div className={styles.toolbar}>
          <label className={styles.searchField}>
            <Search aria-hidden="true" />
            <span className="visually-hidden">Filter table</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by name, asset ID, IP, user…" type="search" />
          </label>
          {DEVICE_STATUSES.map((s) => (
            <button
              key={s}
              className="chip"
              aria-pressed={statuses.includes(s)}
              onClick={() => setStatuses((list) => (list.includes(s) ? list.filter((x) => x !== s) : [...list, s]))}
            >
              <StatusDot status={s} />
              {STATUS_LABEL[s]}
            </button>
          ))}
          <span className={styles.meta}>
            {rows.length} of {all.length} devices
          </span>
        </div>

        <div className={styles.card}>
          <div className={styles.tableScroll}>
            {rows.length === 0 ? (
              <p className={styles.empty}>No devices match the current filters.</p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    {header('name', 'Device')}
                    {header('category', 'Type')}
                    {header('assetTag', 'Asset ID')}
                    {header('ipAddress', 'IP address')}
                    <th scope="col">Assigned to</th>
                    {header('location', 'Location')}
                    {header('warranty', 'Warranty')}
                    {header('status', 'Status')}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d) => {
                    const room = repository.room(d.roomId)!
                    const floor = repository.floor(room.floorId)!
                    const w = warrantyState(d)
                    const open = () => selectDevice(d.id, { focus: true, navigate: true })
                    return (
                      <tr
                        key={d.id}
                        tabIndex={0}
                        onClick={open}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') open()
                        }}
                        title="Show on floorplan"
                      >
                        <td>
                          <span className={styles.cell}>
                            <CategoryIcon category={d.category} className={styles.cellIcon} />
                            <span className="mono">{d.name}</span>
                          </span>
                        </td>
                        <td>{CATEGORY_LABEL[d.category]}</td>
                        <td className="mono">{d.assetTag}</td>
                        <td className="mono">{d.ipAddress ?? '—'}</td>
                        <td>{d.assignedUser ?? '—'}</td>
                        <td>
                          {room.name} <span className={styles.subtle}>· {floor.name}</span>
                        </td>
                        <td className={w.state === 'active' ? undefined : styles.subtle}>
                          {formatDate(d.warrantyExpiration)}
                          {w.state === 'expired' && ' · expired'}
                        </td>
                        <td>
                          <StatusBadge status={d.status} device={d} size="sm" />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
