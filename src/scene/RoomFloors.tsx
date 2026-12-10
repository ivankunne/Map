import { Line } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { memo, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { RoomShape } from '../data/layout/layouts'
import { ROOM_STATUS_TONE } from '../domain/meta'
import type { Room, RoomStatus } from '../domain/types'
import { useAppStore } from '../store/appStore'
import { toShape } from './shapes'
import { ROOM_TONE, type ScenePalette } from './palette'

export interface RoomInfo {
  status: RoomStatus
  /** Devices in the room that match the active filters. */
  matching: number
}

const FLOOR_Y = 0.012
const CLICK_TOLERANCE_PX = 5

interface RoomFloorProps {
  room: Room
  shape: RoomShape
  info: RoomInfo
  palette: ScenePalette
  filtersActive: boolean
}

const RoomFloor = memo(function RoomFloor({ room, shape, info, palette, filtersActive }: RoomFloorProps) {
  const hovered = useAppStore((s) => s.hover?.kind === 'room' && s.hover.id === room.id)
  const selected = useAppStore((s) => s.selectedRoomId === room.id)
  const colorMode = useAppStore((s) => s.colorMode)
  const setHover = useAppStore((s) => s.setHover)
  const selectRoom = useAppStore((s) => s.selectRoom)
  const requestCamera = useAppStore((s) => s.requestCamera)

  const geometry = useMemo(() => {
    const g = new THREE.ShapeGeometry(toShape(shape.polygon))
    g.rotateX(-Math.PI / 2)
    return g
  }, [shape])
  useEffect(() => () => geometry.dispose(), [geometry])

  const outline = useMemo(
    () => [...shape.polygon, shape.polygon[0]].map(([x, z]) => [x, FLOOR_Y + 0.02, z] as [number, number, number]),
    [shape],
  )

  const base =
    colorMode === 'status' && info.status !== 'no-equipment'
      ? palette.statusTint[ROOM_STATUS_TONE[info.status]]
      : palette.room[ROOM_TONE[room.type]]
  const dimmed = filtersActive && info.matching === 0 && !selected
  const color = selected ? palette.roomSelected : hovered ? palette.roomHover : dimmed ? palette.roomMuted : base

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    setHover({ kind: 'room', id: room.id })
  }
  const onOut = () => {
    if (useAppStore.getState().hover?.id === room.id) setHover(null)
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > CLICK_TOLERANCE_PX) return
    selectRoom(room.id)
  }
  const onDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    selectRoom(room.id)
    requestCamera({ kind: 'focus-room', roomId: room.id })
  }

  return (
    <group>
      <mesh
        geometry={geometry}
        position-y={FLOOR_Y}
        receiveShadow
        onPointerOver={onOver}
        onPointerOut={onOut}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        name={`room:${room.id}`}
      >
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {(selected || hovered) && (
        <Line points={outline} color={palette.accent} lineWidth={selected ? 2.6 : 1.4} transparent opacity={selected ? 1 : 0.7} />
      )}
    </group>
  )
})

interface RoomFloorsProps {
  rooms: Room[]
  shapes: Record<string, RoomShape>
  info: Map<string, RoomInfo>
  palette: ScenePalette
  filtersActive: boolean
}

export function RoomFloors({ rooms, shapes, info, palette, filtersActive }: RoomFloorsProps) {
  return (
    <group>
      {rooms.map((room) => (
        <RoomFloor
          key={room.id}
          room={room}
          shape={shapes[room.shapeId]}
          info={info.get(room.id)!}
          palette={palette}
          filtersActive={filtersActive}
        />
      ))}
    </group>
  )
}
