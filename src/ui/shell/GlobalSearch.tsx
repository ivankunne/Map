import { MapPin, Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { repository } from '../../data/repository'
import { SEARCH_FIELD_LABEL, roomStatus, searchDevices, searchRooms } from '../../domain/insights'
import { CATEGORY_LABEL, ROOM_STATUS_TONE, ROOM_TYPE_LABEL } from '../../domain/meta'
import { useAppStore } from '../../store/appStore'
import { CategoryIcon } from '../common/icons'
import { StatusDot } from '../common/Status'
import styles from './GlobalSearch.module.css'

function Highlight({ text, query }: { text: string; query: string }) {
  const idx = text.toLowerCase().indexOf(query.trim().toLowerCase())
  if (idx < 0 || !query.trim()) return <>{text}</>
  const end = idx + query.trim().length
  return (
    <>
      {text.slice(0, idx)}
      <mark className={styles.mark}>{text.slice(idx, end)}</mark>
      {text.slice(end)}
    </>
  )
}

type Item = { kind: 'room'; id: string } | { kind: 'device'; id: string; field: keyof typeof SEARCH_FIELD_LABEL }

/** One search box for the whole building: rooms first, then devices. */
export function GlobalSearch() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const buildingId = useAppStore((s) => s.buildingId)
  const selectDevice = useAppStore((s) => s.selectDevice)
  const selectRoom = useAppStore((s) => s.selectRoom)

  const { rooms, devices, items } = useMemo(() => {
    const allRooms = repository.floors(buildingId).flatMap((f) => repository.rooms(f.id))
    const rooms = searchRooms(allRooms, query, (r) => ROOM_TYPE_LABEL[r.type], 4)
    const devices = searchDevices(repository.devices(), query, 8)
    const items: Item[] = [
      ...rooms.map((r) => ({ kind: 'room' as const, id: r.id })),
      ...devices.map((h) => ({ kind: 'device' as const, id: h.device.id, field: h.field })),
    ]
    return { rooms, devices, items }
  }, [query, buildingId])
  const showResults = open && query.trim().length >= 2

  // Global shortcuts: "/" or Cmd/Ctrl+K focus the search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [])

  const choose = (item: Item) => {
    if (item.kind === 'room') selectRoom(item.id, { focus: true, navigate: true })
    else selectDevice(item.id, { focus: true, navigate: true })
    setOpen(false)
    inputRef.current?.blur()
  }

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault()
      choose(items[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
      inputRef.current?.blur()
    }
  }

  const optionProps = (index: number) => ({
    id: `${listId}-${index}`,
    role: 'option' as const,
    'aria-selected': index === active,
    className: styles.result,
    'data-active': index === active || undefined,
    onPointerDown: (e: React.PointerEvent) => e.preventDefault(),
    onClick: () => choose(items[index]),
    onMouseEnter: () => setActive(index),
  })

  return (
    <div className={styles.root} ref={rootRef}>
      <label className={styles.field}>
        <Search className={styles.icon} aria-hidden="true" />
        <span className="visually-hidden">Search rooms and devices</span>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showResults}
          aria-controls={listId}
          aria-activedescendant={showResults && items[active] ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          placeholder="Search rooms, devices, IP or user…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={styles.input}
          autoComplete="off"
          spellCheck={false}
        />
        {query ? (
          <button
            type="button"
            className={`icon-btn ${styles.clear}`}
            data-size="sm"
            aria-label="Clear search"
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
          >
            <X />
          </button>
        ) : (
          <kbd className={`kbd ${styles.shortcut}`}>/</kbd>
        )}
      </label>

      {showResults && (
        <div className={styles.panel}>
          {items.length === 0 ? (
            <p className={styles.empty}>No rooms or devices match “{query.trim()}”.</p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Search results" className={styles.list}>
              {rooms.length > 0 && (
                <li role="presentation" className={styles.groupLabel}>
                  Rooms
                </li>
              )}
              {rooms.map((room, i) => {
                const floor = repository.floor(room.floorId)!
                return (
                  <li key={room.id} {...optionProps(i)}>
                    <span className={styles.resultIcon}>
                      <MapPin aria-hidden="true" />
                    </span>
                    <span className={styles.resultMain}>
                      <span className={styles.resultTitle}>
                        <Highlight text={room.name} query={query} />
                        <StatusDot status={ROOM_STATUS_TONE[roomStatus(repository.devicesInRoom(room.id))]} />
                      </span>
                      <span className={styles.resultMeta}>
                        {ROOM_TYPE_LABEL[room.type]} · {floor.name} · {room.deviceIds.length} devices
                      </span>
                    </span>
                    <span className={`${styles.match} mono`}>
                      <Highlight text={room.number} query={query} />
                    </span>
                  </li>
                )
              })}
              {devices.length > 0 && (
                <li role="presentation" className={styles.groupLabel}>
                  Devices
                </li>
              )}
              {devices.map((hit, j) => {
                const i = rooms.length + j
                const room = repository.room(hit.device.roomId)!
                const floor = repository.floor(room.floorId)!
                const value = hit.field === 'category' ? CATEGORY_LABEL[hit.device.category] : (hit.device[hit.field] ?? '')
                return (
                  <li key={hit.device.id} {...optionProps(i)}>
                    <span className={styles.resultIcon}>
                      <CategoryIcon category={hit.device.category} />
                    </span>
                    <span className={styles.resultMain}>
                      <span className={styles.resultName}>
                        <Highlight text={hit.device.name} query={hit.field === 'name' ? query : ''} />
                        <StatusDot status={hit.device.status} />
                      </span>
                      <span className={styles.resultMeta}>
                        {CATEGORY_LABEL[hit.device.category]} · {room.name} · {floor.name}
                      </span>
                    </span>
                    {hit.field !== 'name' && (
                      <span className={styles.match}>
                        <span className={styles.matchField}>{SEARCH_FIELD_LABEL[hit.field]}</span>
                        <span className={hit.field === 'assignedUser' || hit.field === 'model' || hit.field === 'category' ? undefined : 'mono'}>
                          <Highlight text={value} query={query} />
                        </span>
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          <div className={styles.footer}>
            <span>
              <kbd className="kbd">↑</kbd>
              <kbd className="kbd">↓</kbd> navigate
            </span>
            <span>
              <kbd className="kbd">↵</kbd> show on floorplan
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
