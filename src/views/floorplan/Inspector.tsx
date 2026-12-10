import { ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { repository } from '../../data/repository'
import { useAppStore } from '../../store/appStore'
import { DeviceDetails } from './DeviceDetails'
import styles from './Inspector.module.css'
import { RoomDetails } from './RoomDetails'
import { navigableRooms, zoneName } from './roomOrder'

const isTyping = (el: EventTarget | null) => {
  const node = el as HTMLElement | null
  return !!node && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA' || node.tagName === 'SELECT' || node.isContentEditable)
}

/**
 * Room overview, or a device drilled into from it. Previous / next (and the
 * ← → keys) step through the floor's equipped rooms without touching the 3D
 * view. On narrow stages it is a bottom sheet that opens at peek height.
 */
export function Inspector() {
  const open = useAppStore((s) => s.inspectorOpen)
  const floorId = useAppStore((s) => s.floorId)
  const roomId = useAppStore((s) => s.selectedRoomId)
  const deviceId = useAppStore((s) => s.selectedDeviceId)
  const close = useAppStore((s) => s.closeInspector)
  const backToRoom = useAppStore((s) => s.showRoomOfSelection)
  const selectRoom = useAppStore((s) => s.selectRoom)
  const [expanded, setExpanded] = useState(false)
  const dragStart = useRef<number | null>(null)

  // A new room opens at peek height; drilling into a device needs the full sheet.
  const [sheetKey, setSheetKey] = useState(`${roomId}:${deviceId}`)
  if (sheetKey !== `${roomId}:${deviceId}`) {
    setSheetKey(`${roomId}:${deviceId}`)
    setExpanded(deviceId !== null)
  }

  const sequence = navigableRooms(floorId)
  const index = roomId ? sequence.findIndex((r) => r.id === roomId) : -1
  const step = (direction: 1 | -1) => {
    if (sequence.length === 0) return
    const next = index < 0 ? (direction === 1 ? 0 : sequence.length - 1) : (index + direction + sequence.length) % sequence.length
    selectRoom(sequence[next].id, { focus: true })
  }

  const stepRef = useRef(step)
  useEffect(() => {
    stepRef.current = step
  })

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight' || e.key === ']') stepRef.current(1)
      else if (e.key === 'ArrowLeft' || e.key === '[') stepRef.current(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])

  const room = roomId ? repository.room(roomId) : undefined
  const device = deviceId ? repository.device(deviceId) : undefined
  if (!open || !room) return null

  const onHandleDown = (e: ReactPointerEvent) => {
    dragStart.current = e.clientY
  }
  const onHandleUp = (e: ReactPointerEvent) => {
    const start = dragStart.current
    dragStart.current = null
    if (start === null) return
    const dy = e.clientY - start
    if (dy < -24) setExpanded(true)
    else if (dy > 24) {
      if (expanded) setExpanded(false)
      else close()
    } else setExpanded((v) => !v)
  }

  return (
    <aside className={styles.panel} data-expanded={expanded || undefined} aria-label={device ? `Device ${device.name}` : `Room ${room.name}`}>
      <button
        className={styles.handle}
        onPointerDown={onHandleDown}
        onPointerUp={onHandleUp}
        aria-label={expanded ? 'Collapse details' : 'Expand details'}
        aria-expanded={expanded}
      >
        <span aria-hidden="true" />
      </button>
      <div className={styles.toolbar}>
        {device ? (
          <button className={`btn ${styles.back}`} data-variant="ghost" data-size="sm" onClick={backToRoom}>
            <ArrowLeft />
            {room.name}
          </button>
        ) : (
          <div className={styles.pager}>
            <button className="icon-btn" data-size="sm" onClick={() => step(-1)} aria-label="Previous room" title="Previous room (←)">
              <ChevronLeft />
            </button>
            <span className={styles.pagerText}>
              {index >= 0 ? (
                <>
                  <strong>{index + 1}</strong> / {sequence.length}
                </>
              ) : (
                zoneName(room.planReference.unit)
              )}
            </span>
            <button className="icon-btn" data-size="sm" onClick={() => step(1)} aria-label="Next room" title="Next room (→)">
              <ChevronRight />
            </button>
          </div>
        )}
        <button className="icon-btn" data-size="sm" onClick={close} aria-label="Close panel" title="Close (Esc)">
          <X />
        </button>
      </div>
      <div className={styles.scroll} key={device?.id ?? room.id}>
        {device ? <DeviceDetails device={device} /> : <RoomDetails room={room} />}
      </div>
    </aside>
  )
}
