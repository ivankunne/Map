import { Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { repository } from '../../data/repository'
import { CATEGORY_LABEL } from '../../domain/meta'
import { SEARCH_FIELD_LABEL, searchDevices } from '../../domain/insights'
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

export function GlobalSearch() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const selectDevice = useAppStore((s) => s.selectDevice)

  const hits = useMemo(() => searchDevices(repository.devices(), query, 10), [query])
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

  const choose = (deviceId: string) => {
    selectDevice(deviceId, { focus: true, navigate: true })
    setOpen(false)
    inputRef.current?.blur()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, hits.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && hits[active]) {
      e.preventDefault()
      choose(hits[active].device.id)
    } else if (e.key === 'Escape') {
      setOpen(false)
      inputRef.current?.blur()
    }
  }

  return (
    <div className={styles.root} ref={rootRef}>
      <label className={styles.field}>
        <Search className={styles.icon} aria-hidden="true" />
        <span className="visually-hidden">Search devices</span>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showResults}
          aria-controls={listId}
          aria-activedescendant={showResults && hits[active] ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          placeholder="Search name, asset ID, IP or user…"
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
          {hits.length === 0 ? (
            <p className={styles.empty}>No devices match “{query.trim()}”.</p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Search results" className={styles.list}>
              {hits.map((hit, i) => {
                const room = repository.room(hit.device.roomId)!
                const floor = repository.floor(room.floorId)!
                const value = hit.device[hit.field] ?? ''
                return (
                  <li
                    key={hit.device.id}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={styles.result}
                    data-active={i === active || undefined}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => choose(hit.device.id)}
                    onMouseEnter={() => setActive(i)}
                  >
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
                        <span className={hit.field === 'assignedUser' || hit.field === 'model' ? undefined : 'mono'}>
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
