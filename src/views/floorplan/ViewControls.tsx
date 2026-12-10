import { Box, FileImage, List, RotateCcw, SlidersHorizontal, Square, Tag, ZoomIn, ZoomOut } from 'lucide-react'
import { useAppStore, type WallsMode } from '../../store/appStore'
import { usePopover } from '../../ui/common/usePopover'
import styles from './StageOverlays.module.css'

const WALL_MODES: { id: WallsMode; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: 'cutaway', label: 'Cut' },
  { id: 'hidden', label: 'Off' },
]

/** Walls, colour mode, labels and drawing overlay — inline on wide stages, in a menu on narrow ones. */
function DisplayOptions({ idPrefix }: { idPrefix: string }) {
  const wallsMode = useAppStore((s) => s.wallsMode)
  const setWallsMode = useAppStore((s) => s.setWallsMode)
  const showLabels = useAppStore((s) => s.showLabels)
  const setShowLabels = useAppStore((s) => s.setShowLabels)
  const showPlan = useAppStore((s) => s.showPlan)
  const setShowPlan = useAppStore((s) => s.setShowPlan)
  const colorMode = useAppStore((s) => s.colorMode)
  const setColorMode = useAppStore((s) => s.setColorMode)

  return (
    <>
      <div className={styles.group}>
        <span className={styles.groupLabel} id={`${idPrefix}-walls`}>
          Walls
        </span>
        <div className="segmented" data-size="sm" role="radiogroup" aria-labelledby={`${idPrefix}-walls`}>
          {WALL_MODES.map((m) => (
            <button key={m.id} role="radio" aria-checked={wallsMode === m.id} onClick={() => setWallsMode(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <span className={styles.sep} aria-hidden="true" />
      <div className={styles.group}>
        <span className={styles.groupLabel} id={`${idPrefix}-colour`}>
          Colour
        </span>
        <div className="segmented" data-size="sm" role="radiogroup" aria-labelledby={`${idPrefix}-colour`}>
          <button role="radio" aria-checked={colorMode === 'type'} onClick={() => setColorMode('type')}>
            Type
          </button>
          <button role="radio" aria-checked={colorMode === 'status'} onClick={() => setColorMode('status')}>
            Status
          </button>
        </div>
      </div>
      <span className={styles.sep} aria-hidden="true" />
      <div className={styles.group}>
        <button className="icon-btn" data-size="sm" aria-pressed={showLabels} onClick={() => setShowLabels(!showLabels)} aria-label="Room labels" title="Room labels">
          <Tag />
        </button>
        <button className="icon-btn" data-size="sm" aria-pressed={showPlan} onClick={() => setShowPlan(!showPlan)} aria-label="Original drawing overlay" title="Overlay original drawing">
          <FileImage />
        </button>
      </div>
    </>
  )
}

function DisplayMenu() {
  const { open, toggle, ref } = usePopover()
  return (
    <div className={`${styles.narrowOnly} ${styles.menuWrap}`} ref={ref}>
      <button className="btn" data-variant="ghost" data-size="sm" aria-expanded={open} aria-haspopup="dialog" onClick={toggle}>
        <SlidersHorizontal />
        Display
      </button>
      {open && (
        <div className={`menu ${styles.displayMenu}`} role="dialog" aria-label="Display options">
          <DisplayOptions idPrefix="menu" />
        </div>
      )}
    </div>
  )
}

export function ViewControls() {
  const preset = useAppStore((s) => s.cameraPreset)
  const setPreset = useAppStore((s) => s.setCameraPreset)
  const requestCamera = useAppStore((s) => s.requestCamera)
  const navigatorOpen = useAppStore((s) => s.navigatorOpen)
  const setNavigatorOpen = useAppStore((s) => s.setNavigatorOpen)

  return (
    <div className={styles.controls} role="toolbar" aria-label="View controls">
      <div className={styles.group}>
        <button className="btn" data-variant="ghost" data-size="sm" aria-pressed={navigatorOpen} onClick={() => setNavigatorOpen(!navigatorOpen)} title="Room list">
          <List />
          Rooms
        </button>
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
        <span className={styles.inlineOnly}>
          <button className="icon-btn" data-size="sm" onClick={() => requestCamera({ kind: 'zoom', direction: 1 })} aria-label="Zoom in" title="Zoom in">
            <ZoomIn />
          </button>
          <button className="icon-btn" data-size="sm" onClick={() => requestCamera({ kind: 'zoom', direction: -1 })} aria-label="Zoom out" title="Zoom out">
            <ZoomOut />
          </button>
        </span>
        <button className="icon-btn" data-size="sm" onClick={() => requestCamera({ kind: 'reset' })} aria-label="Reset camera" title="Reset camera">
          <RotateCcw />
        </button>
      </div>
      <span className={`${styles.sep} ${styles.inlineOnly}`} aria-hidden="true" />
      <div className={`${styles.inlineOnly} ${styles.group}`}>
        <DisplayOptions idPrefix="bar" />
      </div>
      <DisplayMenu />
    </div>
  )
}
