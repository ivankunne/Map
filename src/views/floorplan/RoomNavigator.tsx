import { Crosshair, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { repository } from '../../data/repository'
import { ROOM_STATUS_TONE, ROOM_TYPE_LABEL } from '../../domain/meta'
import { hasActiveFilters, matchesFilters, roomStatus } from '../../domain/insights'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { useAppStore } from '../../store/appStore'
import { StatusDot } from '../../ui/common/Status'
import { NARROW_STAGE_QUERY, zoneName } from './roomOrder'
import styles from './RoomNavigator.module.css'

/**
 * Room list grouped by zone — the precise alternative to picking in 3D.
 * Hovering a row highlights the room in the model; selecting flies to it.
 */
export function RoomNavigator() {
  const open = useAppStore((s) => s.navigatorOpen)
  const setOpen = useAppStore((s) => s.setNavigatorOpen)
  const floorId = useAppStore((s) => s.floorId)
  const selectedRoomId = useAppStore((s) => s.selectedRoomId)
  const filters = useAppStore((s) => s.filters)
  const setHover = useAppStore((s) => s.setHover)
  const selectRoom = useAppStore((s) => s.selectRoom)
  const requestCamera = useAppStore((s) => s.requestCamera)
  const sheet = useMediaQuery(NARROW_STAGE_QUERY)
  const [query, setQuery] = useState('')
  const [equippedOnly, setEquippedOnly] = useState(true)
  const listRef = useRef<HTMLDivElement>(null)

  const filtersActive = hasActiveFilters(filters)
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const byZone = new Map<string, { room: ReturnType<typeof repository.rooms>[number]; count: number; tone: ReturnType<typeof roomStatus> }[]>()
    const rooms = repository
      .rooms(floorId)
      .slice()
      .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }))
    for (const room of rooms) {
      const devices = repository.devicesInRoom(room.id)
      if (equippedOnly && devices.length === 0 && room.id !== selectedRoomId) continue
      if (q && ![room.name, room.number, room.locationCode, ROOM_TYPE_LABEL[room.type]].some((v) => v.toLowerCase().includes(q))) continue
      const count = filtersActive ? devices.filter((d) => matchesFilters(d, filters)).length : devices.length
      const unit = room.planReference.unit
      const list = byZone.get(unit) ?? []
      list.push({ room, count, tone: roomStatus(devices) })
      byZone.set(unit, list)
    }
    return [...byZone.entries()]
  }, [floorId, query, equippedOnly, filters, filtersActive, selectedRoomId])

  const total = groups.reduce((n, [, rooms]) => n + rooms.length, 0)

  // Keep the selected room visible in the list when it is picked in 3D.
  useEffect(() => {
    if (!open || !selectedRoomId) return
    listRef.current?.querySelector<HTMLElement>(`[data-room-id="${selectedRoomId}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, selectedRoomId])

  // Arrow keys move between rows.
  const onListKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const rows = [...(listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-room-id]') ?? [])]
    const index = rows.indexOf(document.activeElement as HTMLButtonElement)
    const next = rows[Math.max(0, Math.min(rows.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1)))]
    if (next) {
      e.preventDefault()
      next.focus()
    }
  }

  if (!open) return null

  return (
    <>
      {sheet && <div className={styles.scrim} onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside className={styles.panel} aria-label="Rooms on this floor">
        <div className={styles.head}>
          <h2 className={styles.title}>
            Rooms <span className={styles.total}>{total}</span>
          </h2>
          <button className="icon-btn" data-size="sm" onClick={() => setOpen(false)} aria-label="Close room list">
            <X />
          </button>
        </div>
        <div className={styles.tools}>
          <label className={styles.search}>
            <Search aria-hidden="true" />
            <span className="visually-hidden">Find a room</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find room, number or type…"
              autoComplete="off"
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  listRef.current?.querySelector<HTMLButtonElement>('button[data-room-id]')?.focus()
                }
              }}
            />
          </label>
          <button className="chip" aria-pressed={equippedOnly} onClick={() => setEquippedOnly((v) => !v)}>
            With equipment
          </button>
        </div>

        <div className={styles.list} ref={listRef} onKeyDown={onListKeyDown}>
          {groups.length === 0 && <p className={styles.empty}>No rooms match “{query}”.</p>}
          {groups.map(([unit, rooms]) => (
            <section key={unit} className={styles.zone} aria-label={zoneName(unit)}>
              <button
                className={styles.zoneHead}
                onClick={() => requestCamera({ kind: 'focus-zone', floorId, unit })}
                title={`Show ${zoneName(unit)} in 3D`}
              >
                <span className={styles.zoneName}>{zoneName(unit)}</span>
                <span className={styles.zoneMeta}>woning {unit}-3</span>
                <Crosshair aria-hidden="true" />
              </button>
              <ul>
                {rooms.map(({ room, count, tone }) => (
                  <li key={room.id}>
                    <button
                      className={styles.row}
                      data-room-id={room.id}
                      aria-current={room.id === selectedRoomId || undefined}
                      data-dimmed={(filtersActive && count === 0) || undefined}
                      onClick={() => {
                        setHover(null)
                        selectRoom(room.id, { focus: true })
                        if (sheet) setOpen(false)
                      }}
                      onMouseEnter={() => setHover({ kind: 'room', id: room.id })}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover({ kind: 'room', id: room.id })}
                      onBlur={() => setHover(null)}
                    >
                      <StatusDot status={ROOM_STATUS_TONE[tone]} />
                      <span className={styles.rowText}>
                        <span className={styles.rowName}>{room.name}</span>
                        <span className={styles.rowMeta}>
                          <span className="mono">{room.number}</span> · {ROOM_TYPE_LABEL[room.type]}
                        </span>
                      </span>
                      {count > 0 && <span className={styles.count}>{count}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </aside>
    </>
  )
}
