import { Check, ChevronDown, MapPin, SlidersHorizontal, X } from 'lucide-react'
import { useMemo } from 'react'
import { repository } from '../../data/repository'
import { CATEGORY_LABEL, DEVICE_CATEGORIES, DEVICE_STATUSES, STATUS_LABEL } from '../../domain/meta'
import { hasActiveFilters, matchesFilters } from '../../domain/insights'
import { useAppStore } from '../../store/appStore'
import { CategoryIcon } from '../../ui/common/icons'
import { StatusDot } from '../../ui/common/Status'
import { usePopover } from '../../ui/common/usePopover'
import styles from './FilterBar.module.css'

function CategoryFilter({ available }: { available: Set<string> }) {
  const categories = useAppStore((s) => s.filters.categories)
  const toggleCategory = useAppStore((s) => s.toggleCategory)
  const setCategories = useAppStore((s) => s.setCategories)
  const { open, toggle, ref } = usePopover()
  const label =
    categories.length === 0 ? 'All types' : categories.length === 1 ? CATEGORY_LABEL[categories[0]] : `${categories.length} types`

  return (
    <div className={styles.popover} ref={ref}>
      <button className="chip" aria-haspopup="true" aria-expanded={open} data-active={categories.length > 0} onClick={toggle}>
        <SlidersHorizontal />
        {label}
        <ChevronDown />
      </button>
      {open && (
        <div className="menu" role="group" aria-label="Device types">
          <div className="menu-label">Device type</div>
          {DEVICE_CATEGORIES.filter((c) => available.has(c)).map((c) => {
            const checked = categories.includes(c)
            return (
              <button key={c} className="menu-item" role="menuitemcheckbox" aria-checked={checked} onClick={() => toggleCategory(c)}>
                <CategoryIcon category={c} />
                <span className={styles.grow}>{CATEGORY_LABEL[c]}</span>
                <span className={styles.check} data-checked={checked || undefined}>
                  {checked && <Check />}
                </span>
              </button>
            )
          })}
          <div className="menu-divider" />
          <button className="menu-item" onClick={() => setCategories([])} disabled={categories.length === 0}>
            Clear type filter
          </button>
        </div>
      )}
    </div>
  )
}

function RoomFilter() {
  const floorId = useAppStore((s) => s.floorId)
  const roomId = useAppStore((s) => s.filters.roomId)
  const setRoomFilter = useAppStore((s) => s.setRoomFilter)
  const rooms = useMemo(
    () => repository.rooms(floorId).filter((r) => r.deviceIds.length > 0).sort((a, b) => a.name.localeCompare(b.name)),
    [floorId],
  )
  return (
    <label className={styles.select} data-active={roomId !== null || undefined}>
      <MapPin aria-hidden="true" />
      <span className="visually-hidden">Filter by room</span>
      <select value={roomId ?? ''} onChange={(e) => setRoomFilter(e.target.value || null)}>
        <option value="">All rooms</option>
        {rooms.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name} ({r.deviceIds.length})
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" />
    </label>
  )
}

export function FilterBar() {
  const floorId = useAppStore((s) => s.floorId)
  const filters = useAppStore((s) => s.filters)
  const toggleStatus = useAppStore((s) => s.toggleStatus)
  const clearFilters = useAppStore((s) => s.clearFilters)

  const devices = repository.devicesOnFloor(floorId)
  const available = useMemo(() => new Set<string>(devices.map((d) => d.category)), [devices])
  const matching = devices.filter((d) => matchesFilters(d, filters)).length
  const active = hasActiveFilters(filters)

  return (
    <div className={styles.bar} role="toolbar" aria-label="Device filters">
      <CategoryFilter available={available} />
      <div className={styles.statuses} role="group" aria-label="Status">
        {DEVICE_STATUSES.map((s) => (
          <button key={s} className="chip" aria-pressed={filters.statuses.includes(s)} onClick={() => toggleStatus(s)}>
            <StatusDot status={s} />
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      <RoomFilter />
      <div className={styles.result} aria-live="polite">
        {active ? (
          <>
            <span>
              <strong>{matching}</strong> of {devices.length} devices match
            </span>
            <button className="btn" data-variant="ghost" data-size="sm" onClick={clearFilters}>
              <X />
              Clear
            </button>
          </>
        ) : (
          <span>
            <strong>{devices.length}</strong> devices on this floor
          </span>
        )}
      </div>
    </div>
  )
}
