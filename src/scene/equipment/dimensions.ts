import type { DeviceCategory } from '../../domain/types'

/** Physical dimensions shared by the 3D models and the UI (metres / rack units). */
export const RACK_U = 0.075
export const RACK_BASE = 0.08
export const WALL_RACK_BASE = 0.4
export const DESK_TOP = 0.75
export const SHELF_LEVELS = [0.1, 0.55, 1.0, 1.45]

export const RACK_UNITS: Partial<Record<DeviceCategory, number>> = {
  server: 2,
  storage: 2,
  ups: 2,
  switch: 1,
  router: 1,
  firewall: 1,
}
