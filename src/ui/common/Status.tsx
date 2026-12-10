import { ROOM_STATUS_LABEL, ROOM_STATUS_TONE, STATUS_LABEL } from '../../domain/meta'
import type { Device, DeviceStatus, RoomStatus } from '../../domain/types'
import styles from './Status.module.css'

export function StatusDot({ status, className }: { status: DeviceStatus; className?: string }) {
  return <span className={`${styles.dot} ${className ?? ''}`} data-tone={status} aria-hidden="true" />
}

/** Status pill. Spare devices read "In stock" on the neutral tone. */
export function StatusBadge({ status, device, size = 'md' }: { status: DeviceStatus; device?: Device; size?: 'sm' | 'md' }) {
  const spare = device?.lifecycle === 'spare'
  return (
    <span className={styles.badge} data-tone={spare ? 'unknown' : status} data-size={size}>
      <StatusDot status={spare ? 'unknown' : status} />
      {spare ? 'In stock' : STATUS_LABEL[status]}
    </span>
  )
}

export function RoomStatusBadge({ status }: { status: RoomStatus }) {
  const tone = ROOM_STATUS_TONE[status]
  return (
    <span className={styles.badge} data-tone={tone} data-size="md">
      <StatusDot status={tone} />
      {ROOM_STATUS_LABEL[status]}
    </span>
  )
}
