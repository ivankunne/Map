import { ROOM_STATUS_LABEL, ROOM_STATUS_TONE } from '../../domain/meta'
import type { RoomTone } from '../../scene/palette'
import { useAppStore } from '../../store/appStore'
import styles from './StageOverlays.module.css'

const TONE_LEGEND: { tone: RoomTone; label: string }[] = [
  { tone: 'work', label: 'Workspace' },
  { tone: 'meeting', label: 'Meeting' },
  { tone: 'technical', label: 'Technical' },
  { tone: 'support', label: 'Support' },
  { tone: 'circulation', label: 'Circulation' },
  { tone: 'sanitary', label: 'Sanitary' },
]

const ROOM_STATUSES = ['operational', 'attention', 'critical', 'no-equipment'] as const

export function Legend() {
  const colorMode = useAppStore((s) => s.colorMode)
  const inspectorOpen = useAppStore((s) => s.inspectorOpen)
  return (
    <div className={styles.legend} data-shifted={inspectorOpen || undefined} aria-label="Legend">
      <ul className={styles.legendList}>
        {colorMode === 'type'
          ? TONE_LEGEND.map((t) => (
              <li key={t.tone}>
                <span className={styles.swatch} data-room-tone={t.tone} />
                {t.label}
              </li>
            ))
          : ROOM_STATUSES.map((s) => (
              <li key={s}>
                <span className={styles.swatch} data-status-tone={ROOM_STATUS_TONE[s]} />
                {ROOM_STATUS_LABEL[s]}
              </li>
            ))}
      </ul>
      <ul className={styles.legendList}>
        <li>
          <span className={styles.beacon} data-tone="warning" />
          Device warning
        </li>
        <li>
          <span className={styles.beacon} data-tone="offline" />
          Device offline
        </li>
      </ul>
      <p className={styles.hint}>Click a room or its label · ← → next room · Double-click to zoom · Zoom in to pick devices</p>
    </div>
  )
}
