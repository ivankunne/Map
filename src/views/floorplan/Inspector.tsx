import { ArrowLeft, X } from 'lucide-react'
import { useEffect } from 'react'
import { repository } from '../../data/repository'
import { useAppStore } from '../../store/appStore'
import { DeviceDetails } from './DeviceDetails'
import styles from './Inspector.module.css'
import { RoomDetails } from './RoomDetails'

/** Right-hand panel: room overview, or a device drilled into from it. */
export function Inspector() {
  const open = useAppStore((s) => s.inspectorOpen)
  const roomId = useAppStore((s) => s.selectedRoomId)
  const deviceId = useAppStore((s) => s.selectedDeviceId)
  const close = useAppStore((s) => s.closeInspector)
  const backToRoom = useAppStore((s) => s.showRoomOfSelection)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.key === 'Escape' && target.tagName !== 'INPUT') close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])

  const room = roomId ? repository.room(roomId) : undefined
  const device = deviceId ? repository.device(deviceId) : undefined
  if (!open || !room) return null

  return (
    <aside className={styles.panel} id="inspector-panel" aria-label={device ? `Device ${device.name}` : `Room ${room.name}`}>
      <div className={styles.toolbar}>
        {device ? (
          <button className="btn" data-variant="ghost" data-size="sm" onClick={backToRoom}>
            <ArrowLeft />
            {room.name}
          </button>
        ) : (
          <span className={styles.crumb}>Room details</span>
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
