import { memo, useEffect, useMemo } from 'react'
import { getLayout } from '../../data/layout/layouts'
import { repository } from '../../data/repository'
import { LABELLED_ROOM_TYPES } from '../../domain/meta'
import { hasActiveFilters, matchesFilters } from '../../domain/insights'
import type { Room } from '../../domain/types'
import { labelRegistry, type LabelAnchor } from '../../scene/labelRegistry'
import { useAppStore } from '../../store/appStore'
import styles from './RoomLabelLayer.module.css'

const Label = memo(function Label({ room, count, dimmed }: { room: Room; count: number; dimmed: boolean }) {
  const selected = useAppStore((s) => s.selectedRoomId === room.id)
  const hovered = useAppStore((s) => s.hover?.kind === 'room' && s.hover.id === room.id)
  return (
    <div
      ref={(el) => {
        labelRegistry.setElement(room.id, el)
        return () => labelRegistry.setElement(room.id, null)
      }}
      className={styles.label}
      data-culled="true"
      data-selected={selected || undefined}
      data-hovered={hovered || undefined}
      data-dimmed={dimmed || undefined}
    >
      <span className={styles.name}>{room.name}</span>
      {count > 0 && <span className={styles.count}>{count}</span>}
    </div>
  )
})

/** Room name chips over the 3D view; positioned by the scene's LabelProjector. */
export function RoomLabelLayer() {
  const floorId = useAppStore((s) => s.floorId)
  const show = useAppStore((s) => s.showLabels)
  const filters = useAppStore((s) => s.filters)

  const rooms = useMemo(() => repository.rooms(floorId).filter((r) => LABELLED_ROOM_TYPES.has(r.type)), [floorId])

  useEffect(() => {
    const layout = getLayout(repository.floor(floorId)!.layoutId)
    const anchors = new Map<string, LabelAnchor>()
    for (const room of rooms) {
      const shape = layout.rooms[room.shapeId]
      anchors.set(room.id, { x: shape.anchor[0], z: shape.anchor[1], priority: room.deviceIds.length * 10 + shape.area })
    }
    labelRegistry.setAnchors(anchors)
  }, [floorId, rooms])

  if (!show) return null
  const active = hasActiveFilters(filters)
  return (
    <div className={styles.layer} aria-hidden="true">
      {rooms.map((room) => {
        const count = active ? repository.devicesInRoom(room.id).filter((d) => matchesFilters(d, filters)).length : room.deviceIds.length
        return <Label key={room.id} room={room} count={count} dimmed={active && count === 0} />
      })}
    </div>
  )
}
