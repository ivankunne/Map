import type { ThreeEvent } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { pickRoom } from '../data/layout/spatial'
import type { Vec2 } from '../domain/types'
import { useAppStore } from '../store/appStore'

const CLICK_TOLERANCE_PX = 6
/** How far (m) a click in an empty room may snap to an equipped neighbour. */
const SNAP_MOUSE = 0.5
const SNAP_TOUCH = 1.1

/**
 * Forgiving room picking. Instead of each room floor handling its own events
 * (which leaves dead zones on walls and lets furniture swallow clicks), every
 * hit — floor, wall, desk, rack frame — is resolved to the room under its
 * ground point. Devices handle their own events (and stop propagation) only
 * when zoomed in far enough to target them deliberately.
 */
export function PickSurface({ floorId, children }: { floorId: string; children: ReactNode }) {
  const setHover = useAppStore((s) => s.setHover)
  const selectRoom = useAppStore((s) => s.selectRoom)
  const requestCamera = useAppStore((s) => s.requestCamera)

  // Hover uses the same snapping as click, so the highlight always shows what a click will select.
  const resolve = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const point: Vec2 = [e.point.x, e.point.z]
    const touch = (e.nativeEvent as PointerEvent).pointerType === 'touch'
    return { room: pickRoom(floorId, point, touch ? SNAP_TOUCH : SNAP_MOUSE), point }
  }

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    // Touch has no hover; a tap would otherwise leave a stale highlight.
    if (e.pointerType === 'touch') return
    const { room } = resolve(e)
    setHover(room ? { kind: 'room', id: room.id } : null)
  }

  const onPointerOut = () => {
    if (useAppStore.getState().hover?.kind === 'room') setHover(null)
  }

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > CLICK_TOLERANCE_PX) return
    const { room, point } = resolve(e)
    if (room) selectRoom(room.id, { point })
  }

  const onDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const { room, point } = resolve(e)
    if (!room) return
    selectRoom(room.id, { point })
    requestCamera({ kind: 'focus-room', roomId: room.id })
  }

  return (
    <group onPointerMove={onPointerMove} onPointerOut={onPointerOut} onClick={onClick} onDoubleClick={onDoubleClick}>
      {children}
    </group>
  )
}
