import { useMemo } from 'react'
import { repository } from '../data/repository'
import { deviceStats } from '../domain/insights'
import FloorplanCanvas from '../scene/FloorplanCanvas'
import { useAppStore } from '../store/appStore'
import { StatCards } from '../ui/dashboard/StatCards'
import { statsDetail } from '../ui/dashboard/statsDetail'
import { FilterBar } from './floorplan/FilterBar'
import { FloorHeader } from './floorplan/FloorHeader'
import { HoverCard } from './floorplan/HoverCard'
import { Inspector } from './floorplan/Inspector'
import { Legend } from './floorplan/Legend'
import { RoomLabelLayer } from './floorplan/RoomLabelLayer'
import { RoomNavigator } from './floorplan/RoomNavigator'
import { ViewControls } from './floorplan/ViewControls'
import styles from './FloorplanView.module.css'

export default function FloorplanView() {
  const floorId = useAppStore((s) => s.floorId)
  const navigatorOpen = useAppStore((s) => s.navigatorOpen)
  const { stats, detail } = useMemo(() => {
    const devices = repository.devicesOnFloor(floorId)
    return { stats: deviceStats(devices), detail: statsDetail(devices) }
  }, [floorId])

  return (
    <div className={styles.view}>
      <div className={styles.top}>
        <StatCards stats={stats} detail={detail} />
        <FilterBar />
      </div>
      <div className={styles.stage} data-nav={navigatorOpen || undefined}>
        <FloorplanCanvas />
        <RoomLabelLayer />
        <FloorHeader />
        <ViewControls />
        <Legend />
        <RoomNavigator />
        <Inspector />
        <HoverCard />
      </div>
    </div>
  )
}
