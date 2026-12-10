import { Building2, Check, ChevronDown, Menu } from 'lucide-react'
import { repository } from '../../data/repository'
import { useAppStore } from '../../store/appStore'
import { usePopover } from '../common/usePopover'
import { GlobalSearch } from './GlobalSearch'
import { Notifications } from './Notifications'
import { ProfileMenu } from './ProfileMenu'
import styles from './TopBar.module.css'

function BuildingSelect() {
  const buildingId = useAppStore((s) => s.buildingId)
  const setBuilding = useAppStore((s) => s.setBuilding)
  const { open, toggle, setOpen, ref } = usePopover()
  const current = repository.building(buildingId)!

  return (
    <div className={styles.popover} ref={ref}>
      <button className={`btn ${styles.building}`} data-variant="ghost" aria-haspopup="listbox" aria-expanded={open} onClick={toggle}>
        <Building2 />
        <span className={styles.buildingText}>
          <span className={styles.buildingName}>{current.name}</span>
          <span className={styles.buildingAddr}>{current.city}</span>
        </span>
        <ChevronDown />
      </button>
      {open && (
        <div className="menu" role="listbox" aria-label="Building">
          <div className="menu-label">Buildings</div>
          {repository.buildings().map((b) => (
            <button
              key={b.id}
              role="option"
              aria-selected={b.id === buildingId}
              className="menu-item"
              disabled={!b.hasFloorplan}
              onClick={() => {
                setBuilding(b.id)
                setOpen(false)
              }}
            >
              <Building2 />
              <span className={styles.optionText}>
                <span>{b.name}</span>
                <span className={styles.optionSub}>{b.hasFloorplan ? `${b.address} · ${b.floorIds.length} floors` : 'No floorplan imported yet'}</span>
              </span>
              {b.id === buildingId && <Check className={styles.check} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function FloorSwitcher() {
  const buildingId = useAppStore((s) => s.buildingId)
  const floorId = useAppStore((s) => s.floorId)
  const setFloor = useAppStore((s) => s.setFloor)
  const view = useAppStore((s) => s.view)
  const setView = useAppStore((s) => s.setView)
  const floors = repository.floors(buildingId)

  return (
    <div className="segmented" role="radiogroup" aria-label="Floor">
      {floors.map((f) => (
        <button
          key={f.id}
          role="radio"
          aria-checked={f.id === floorId}
          title={f.name}
          onClick={() => {
            setFloor(f.id)
            if (view !== 'floorplan' && view !== 'overview') setView('floorplan')
          }}
        >
          <span className={styles.floorPrefix}>F</span>
          {f.level}
        </button>
      ))}
    </div>
  )
}

export function TopBar({ onOpenNav }: { onOpenNav: () => void }) {
  return (
    <header className={styles.bar}>
      <button className={`icon-btn ${styles.menuBtn}`} onClick={onOpenNav} aria-label="Open navigation">
        <Menu />
      </button>
      <div className={styles.context}>
        <BuildingSelect />
        <span className={styles.divider} aria-hidden="true" />
        <FloorSwitcher />
      </div>
      <div className={styles.search}>
        <GlobalSearch />
      </div>
      <div className={styles.actions}>
        <Notifications />
        <ProfileMenu />
      </div>
    </header>
  )
}
