import { Box, FileImage, RotateCcw, Square, Tag, ZoomIn, ZoomOut } from 'lucide-react'
import { useAppStore, type WallsMode } from '../../store/appStore'
import styles from './StageOverlays.module.css'

const WALL_MODES: { id: WallsMode; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: 'cutaway', label: 'Cut' },
  { id: 'hidden', label: 'Off' },
]

export function ViewControls() {
  const preset = useAppStore((s) => s.cameraPreset)
  const setPreset = useAppStore((s) => s.setCameraPreset)
  const requestCamera = useAppStore((s) => s.requestCamera)
  const wallsMode = useAppStore((s) => s.wallsMode)
  const setWallsMode = useAppStore((s) => s.setWallsMode)
  const showLabels = useAppStore((s) => s.showLabels)
  const setShowLabels = useAppStore((s) => s.setShowLabels)
  const showPlan = useAppStore((s) => s.showPlan)
  const setShowPlan = useAppStore((s) => s.setShowPlan)
  const colorMode = useAppStore((s) => s.colorMode)
  const setColorMode = useAppStore((s) => s.setColorMode)

  return (
    <div className={styles.controls} role="toolbar" aria-label="View controls">
      <div className={styles.group}>
        <div className="segmented" data-size="sm" role="radiogroup" aria-label="Camera angle">
          <button role="radio" aria-checked={preset === 'iso'} onClick={() => setPreset('iso')} title="Isometric view">
            <Box aria-hidden="true" />
            3D
          </button>
          <button role="radio" aria-checked={preset === 'top'} onClick={() => setPreset('top')} title="Top-down view">
            <Square aria-hidden="true" />
            Top
          </button>
        </div>
        <button className="icon-btn" data-size="sm" onClick={() => requestCamera({ kind: 'zoom', direction: 1 })} aria-label="Zoom in" title="Zoom in">
          <ZoomIn />
        </button>
        <button className="icon-btn" data-size="sm" onClick={() => requestCamera({ kind: 'zoom', direction: -1 })} aria-label="Zoom out" title="Zoom out">
          <ZoomOut />
        </button>
        <button className="icon-btn" data-size="sm" onClick={() => requestCamera({ kind: 'reset' })} aria-label="Reset camera" title="Reset camera">
          <RotateCcw />
        </button>
      </div>
      <span className={styles.sep} aria-hidden="true" />
      <div className={styles.group}>
        <span className={styles.groupLabel} id="walls-label">
          Walls
        </span>
        <div className="segmented" data-size="sm" role="radiogroup" aria-labelledby="walls-label">
          {WALL_MODES.map((m) => (
            <button key={m.id} role="radio" aria-checked={wallsMode === m.id} onClick={() => setWallsMode(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <span className={styles.sep} aria-hidden="true" />
      <div className={styles.group}>
        <span className={styles.groupLabel} id="color-label">
          Colour
        </span>
        <div className="segmented" data-size="sm" role="radiogroup" aria-labelledby="color-label">
          <button role="radio" aria-checked={colorMode === 'type'} onClick={() => setColorMode('type')}>
            Type
          </button>
          <button role="radio" aria-checked={colorMode === 'status'} onClick={() => setColorMode('status')}>
            Status
          </button>
        </div>
        <button className="icon-btn" data-size="sm" aria-pressed={showLabels} onClick={() => setShowLabels(!showLabels)} aria-label="Room labels" title="Room labels">
          <Tag />
        </button>
        <button className="icon-btn" data-size="sm" aria-pressed={showPlan} onClick={() => setShowPlan(!showPlan)} aria-label="Original drawing overlay" title="Overlay original drawing">
          <FileImage />
        </button>
      </div>
    </div>
  )
}
