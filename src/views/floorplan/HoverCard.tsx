import { useEffect, useRef, type ReactNode } from 'react'
import { repository } from '../../data/repository'
import { CATEGORY_LABEL, ROOM_STATUS_LABEL, ROOM_STATUS_TONE, ROOM_TYPE_LABEL, STATUS_LABEL } from '../../domain/meta'
import { roomStatus } from '../../domain/insights'
import { plural } from '../../lib/format'
import { useAppStore } from '../../store/appStore'
import { CategoryIcon } from '../../ui/common/icons'
import { StatusDot } from '../../ui/common/Status'
import styles from './StageOverlays.module.css'

/** Small card that follows the pointer while hovering a room or device in the 3D view. */
export function HoverCard() {
  const hover = useAppStore((s) => s.hover)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = ref.current
      if (!el) return
      // Only describe hovers that come from the 3D view; lists and panels show their own context.
      const target = e.target as Element | null
      const inScene = !!target?.closest('canvas, [data-scene-overlay]')
      if (inScene) delete el.dataset.away
      else el.dataset.away = 'true'
      const pad = 14
      const rect = el.getBoundingClientRect()
      const x = Math.min(e.clientX + pad, window.innerWidth - rect.width - 8)
      const y = e.clientY + pad + rect.height > window.innerHeight ? e.clientY - rect.height - pad : e.clientY + pad
      el.style.transform = `translate(${x}px, ${y}px)`
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  let body: ReactNode = null
  if (hover?.kind === 'room') {
    const room = repository.room(hover.id)
    if (room) {
      const devices = repository.devicesInRoom(room.id)
      const status = roomStatus(devices)
      body = (
        <>
          <span className={styles.cardEyebrow}>
            {ROOM_TYPE_LABEL[room.type]} · {room.number}
          </span>
          <strong className={styles.cardTitle}>{room.name}</strong>
          <span className={styles.cardMeta}>
            {devices.length ? (
              <>
                <StatusDot status={ROOM_STATUS_TONE[status]} /> {plural(devices.length, 'device')} · {ROOM_STATUS_LABEL[status]}
              </>
            ) : (
              'No equipment'
            )}
          </span>
        </>
      )
    }
  } else if (hover?.kind === 'device') {
    const device = repository.device(hover.id)
    if (device) {
      const spare = device.lifecycle === 'spare'
      body = (
        <>
          <span className={styles.cardEyebrow}>
            <CategoryIcon category={device.category} className={styles.cardIcon} /> {CATEGORY_LABEL[device.category]}
          </span>
          <strong className={`${styles.cardTitle} mono`}>{device.name}</strong>
          <span className={styles.cardMeta}>
            <StatusDot status={spare ? 'unknown' : device.status} />
            {spare ? 'In stock' : STATUS_LABEL[device.status]}
            {device.ipAddress && <span className="mono"> · {device.ipAddress}</span>}
          </span>
        </>
      )
    }
  }

  return (
    <div ref={ref} className={styles.hoverCard} data-visible={body ? true : undefined} aria-hidden="true">
      {body}
    </div>
  )
}
