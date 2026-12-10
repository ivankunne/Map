import { repository } from '../../data/repository'
import type { Room } from '../../domain/types'

/** Display name for a group of rooms that share a unit on the drawing. */
export const zoneName = (unit: string) => `Zone ${unit}`

/** Rooms with equipment on a floor, in room-number order: the sequence used by previous / next. */
export function navigableRooms(floorId: string): Room[] {
  return repository
    .rooms(floorId)
    .filter((r) => r.deviceIds.length > 0)
    .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }))
}

/**
 * Viewport query matching the stage container query `(max-width: 48rem)` used
 * for bottom sheets: the stage is the viewport minus the 4rem icon rail.
 */
export const NARROW_STAGE_QUERY = '(max-width: 52rem)'
