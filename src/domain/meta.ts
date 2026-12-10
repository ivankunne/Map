import type { DeviceCategory, DeviceGroup, DeviceStatus, RoomStatus, RoomType } from './types'

export const DEVICE_STATUSES: DeviceStatus[] = ['online', 'warning', 'offline', 'unknown']

export const STATUS_LABEL: Record<DeviceStatus, string> = {
  online: 'Online',
  warning: 'Warning',
  offline: 'Offline',
  unknown: 'Unknown',
}

export const ROOM_STATUS_LABEL: Record<RoomStatus, string> = {
  operational: 'Operational',
  attention: 'Needs attention',
  critical: 'Critical',
  'no-equipment': 'No equipment',
}

/** Maps a room status onto the shared device status colour scale. */
export const ROOM_STATUS_TONE: Record<RoomStatus, DeviceStatus> = {
  operational: 'online',
  attention: 'warning',
  critical: 'offline',
  'no-equipment': 'unknown',
}

export const DEVICE_CATEGORIES: DeviceCategory[] = [
  'desktop',
  'laptop',
  'monitor',
  'server',
  'storage',
  'switch',
  'router',
  'firewall',
  'access-point',
  'printer',
  'ups',
  'display',
  'conference',
]

export const CATEGORY_LABEL: Record<DeviceCategory, string> = {
  desktop: 'Desktop',
  laptop: 'Laptop',
  monitor: 'Monitor',
  server: 'Server',
  storage: 'Storage',
  switch: 'Switch',
  router: 'Router',
  firewall: 'Firewall',
  'access-point': 'Access point',
  printer: 'Printer',
  ups: 'UPS',
  display: 'Display',
  conference: 'Video bar',
}

export const CATEGORY_GROUP: Record<DeviceCategory, DeviceGroup> = {
  desktop: 'computer',
  laptop: 'computer',
  monitor: 'peripheral',
  server: 'server',
  storage: 'server',
  switch: 'network',
  router: 'network',
  firewall: 'network',
  'access-point': 'network',
  printer: 'peripheral',
  ups: 'power',
  display: 'av',
  conference: 'av',
}

export const ROOM_TYPE_LABEL: Record<RoomType, string> = {
  'server-room': 'Server room',
  'network-closet': 'Network closet',
  'it-office': 'IT office',
  'open-office': 'Open office',
  office: 'Office',
  'meeting-room': 'Meeting room',
  reception: 'Reception',
  utility: 'Print & utility',
  storage: 'Storage',
  pantry: 'Pantry',
  circulation: 'Circulation',
  sanitary: 'Sanitary',
}

/** Room types that are shown with a persistent label in the 3D view. */
export const LABELLED_ROOM_TYPES: ReadonlySet<RoomType> = new Set<RoomType>([
  'server-room',
  'network-closet',
  'it-office',
  'open-office',
  'office',
  'meeting-room',
  'reception',
  'utility',
  'storage',
  'pantry',
])

export function isNetworkCategory(category: DeviceCategory): boolean {
  return CATEGORY_GROUP[category] === 'network'
}
