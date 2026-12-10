/**
 * Domain model for the IT asset map.
 *
 * Descriptive records (Building, Floor, Room, Device) are deliberately free of
 * 3D coordinates. Spatial data lives in the layout (room shapes) and in
 * Fixture / DevicePlacement records, so a real asset-management backend can
 * supply the descriptive data while positions come from a separate source.
 */

export type DeviceStatus = 'online' | 'warning' | 'offline' | 'unknown'

export type DeviceCategory =
  | 'desktop'
  | 'laptop'
  | 'monitor'
  | 'server'
  | 'storage'
  | 'switch'
  | 'router'
  | 'firewall'
  | 'access-point'
  | 'printer'
  | 'ups'
  | 'display'
  | 'conference'

/** Coarse grouping used by dashboard statistics and filters. */
export type DeviceGroup = 'computer' | 'server' | 'network' | 'peripheral' | 'power' | 'av'

export type RoomType =
  | 'server-room'
  | 'network-closet'
  | 'it-office'
  | 'open-office'
  | 'office'
  | 'meeting-room'
  | 'reception'
  | 'utility'
  | 'storage'
  | 'pantry'
  | 'circulation'
  | 'sanitary'

export type RoomStatus = 'operational' | 'attention' | 'critical' | 'no-equipment'

export interface Building {
  id: string
  code: string
  name: string
  address: string
  city: string
  floorIds: string[]
  /** False when no floorplan has been imported yet; the UI shows it as unavailable. */
  hasFloorplan: boolean
}

export interface Floor {
  id: string
  buildingId: string
  level: number
  name: string
  /** Id of the geometric layout used to draw this floor. */
  layoutId: string
  /** Explains provenance when the layout is shared with another floor. */
  layoutNote?: string
}

export interface PlanReference {
  /** Unit number on the architectural drawing, e.g. "19" for "woning 19-3". */
  unit: string
  /** Original room label on the drawing, e.g. "slaapkamer". */
  label: string
  /** Usable floor area (VBR) printed on the drawing, in m². */
  area?: number
}

export interface Room {
  id: string
  floorId: string
  /** Human facing room number, e.g. "3.19.01". */
  number: string
  /** Stable location identifier shared with facilities / asset systems. */
  locationCode: string
  name: string
  type: RoomType
  description: string
  /** Id of the polygon in the floor layout. */
  shapeId: string
  planReference: PlanReference
  deviceIds: string[]
}

export interface Device {
  id: string
  assetTag: string
  name: string
  category: DeviceCategory
  manufacturer: string
  model: string
  serialNumber: string
  hostname?: string
  ipAddress?: string
  macAddress?: string
  operatingSystem?: string
  firmware?: string
  assignedUser?: string
  roomId: string
  status: DeviceStatus
  /** 'spare' devices are stocked, not deployed: shown as inactive and excluded from alerts. */
  lifecycle: 'deployed' | 'spare'
  /** ISO dates (YYYY-MM-DD). */
  purchaseDate: string
  warrantyExpiration: string
  lastMaintenance: string
  notes?: string
}

/* ------------------------------------------------------------------ */
/* Spatial model                                                       */
/* ------------------------------------------------------------------ */

/** [x, z] in metres, in the floor's world coordinate system. */
export type Vec2 = [number, number]

export type FixtureKind =
  | 'desk'
  | 'rack'
  | 'wall-rack'
  | 'meeting-table'
  | 'wall-mount'
  | 'shelf'
  | 'pad'
  | 'ceiling'

/** Furniture or infrastructure that devices are mounted on / placed at. */
export interface Fixture {
  id: string
  roomId: string
  kind: FixtureKind
  position: Vec2
  /** Rotation around the vertical axis in radians. */
  rotation: number
  /** Footprint in metres [width, depth], where relevant. */
  size?: Vec2
}

/**
 * Where a device sits. `slot` meaning depends on the fixture kind:
 * rack/wall-rack → lowest rack unit index; desk → 'monitor-1' | 'monitor-2' | 'tower' | 'laptop';
 * wall-mount → 'screen' | 'bar'; shelf → shelf index; pad / ceiling → 0.
 */
export interface DevicePlacement {
  deviceId: string
  fixtureId: string
  slot: string | number
}
