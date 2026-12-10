/**
 * Spatial queries over a floor's rooms: which room is at a point, and which
 * rooms are close to it. Used for forgiving picking in the 3D view (clicks on
 * walls or furniture resolve to the room underneath) and for "nearby rooms"
 * suggestions that let users correct a mis-tap in one step.
 */
import type { Room, Vec2 } from '../../domain/types'
import { distanceToPolygon } from '../../lib/geometry'
import { repository } from '../repository'
import { getLayout } from './layouts'

/** Points on an exterior wall fall just outside every room polygon; accept them within this margin. */
const EDGE_TOLERANCE = 0.45

function floorShapes(floorId: string) {
  const floor = repository.floor(floorId)
  if (!floor) return []
  const layout = getLayout(floor.layoutId)
  return repository.rooms(floorId).map((room) => ({ room, polygon: layout.rooms[room.shapeId].polygon }))
}

export function roomAtPoint(floorId: string, point: Vec2): Room | null {
  let best: Room | null = null
  let bestDistance = EDGE_TOLERANCE
  for (const { room, polygon } of floorShapes(floorId)) {
    const d = distanceToPolygon(point, polygon)
    if (d === 0) return room
    if (d < bestDistance) {
      bestDistance = d
      best = room
    }
  }
  return best
}

/** Rooms within `radius` metres of a point, closest first, rooms with equipment preferred on ties. */
export function nearbyRooms(floorId: string, point: Vec2, excludeId: string | null, limit = 4, radius = 3): Room[] {
  return floorShapes(floorId)
    .filter(({ room }) => room.id !== excludeId)
    .map(({ room, polygon }) => ({ room, d: distanceToPolygon(point, polygon) }))
    .filter(({ d }) => d <= radius)
    .sort((a, b) => a.d - b.d || b.room.deviceIds.length - a.room.deviceIds.length)
    .slice(0, limit)
    .map(({ room }) => room)
}

/** Rooms sharing a wall (or within a wall's thickness) with the given room. */
export function adjacentRooms(floorId: string, roomId: string, limit = 5): Room[] {
  const shapes = floorShapes(floorId)
  const self = shapes.find((s) => s.room.id === roomId)
  if (!self) return []
  const touches = (a: Vec2[], b: Vec2[]) => a.some((v) => distanceToPolygon(v, b) < 0.35) || b.some((v) => distanceToPolygon(v, a) < 0.35)
  return shapes
    .filter((s) => s.room.id !== roomId && touches(self.polygon, s.polygon))
    .map((s) => s.room)
    .sort((a, b) => Number(b.deviceIds.length > 0) - Number(a.deviceIds.length > 0) || a.number.localeCompare(b.number))
    .slice(0, limit)
}

/**
 * Picks the room under a point, snapping to an equipped neighbour when the
 * point lands in an empty room (corridor, stair core, washroom) within
 * `snap` metres of one. Taps meant for an office often land a step too far.
 */
export function pickRoom(floorId: string, point: Vec2, snap: number): Room | null {
  const room = roomAtPoint(floorId, point)
  if (!room || room.deviceIds.length > 0 || snap <= 0) return room
  const equipped = nearbyRooms(floorId, point, room.id, 6, snap).find((r) => r.deviceIds.length > 0)
  return equipped ?? room
}
