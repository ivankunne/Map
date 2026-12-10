import { getLayout } from '../../data/layout/layouts'
import { repository } from '../../data/repository'
import { useAppStore } from '../../store/appStore'
import styles from './StageOverlays.module.css'

export function FloorHeader() {
  const floorId = useAppStore((s) => s.floorId)
  const floor = repository.floor(floorId)!
  const building = repository.building(floor.buildingId)!
  const layout = getLayout(floor.layoutId)
  return (
    <div className={styles.header}>
      <span className="eyebrow">
        {building.name} · {building.city}
      </span>
      <h1 className={styles.title}>
        {floor.name}
        <span className={styles.sheet}>
          Sheet {layout.source.sheet} — {layout.source.title}
        </span>
      </h1>
      {floor.layoutNote && <p className={styles.note}>{floor.layoutNote}</p>}
    </div>
  )
}
