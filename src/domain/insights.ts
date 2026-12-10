/** Pure derivations over the device data: statistics, health, filtering, search. */
import { CATEGORY_GROUP, CATEGORY_LABEL } from './meta'
import type { Device, DeviceCategory, DeviceStatus, Room, RoomStatus } from './types'

export interface DeviceStats {
  total: number
  computers: number
  servers: number
  network: number
  online: number
  warning: number
  offline: number
  /** Deployed devices that are not reporting. */
  unknown: number
  /** Stocked, not deployed (shown as inactive). */
  spare: number
  /** Deployed devices with a warning or not reporting. */
  attention: number
}

export function requiresAttention(device: Device): boolean {
  if (device.lifecycle === 'spare') return false
  return device.status === 'warning' || device.status === 'unknown'
}

export function deviceStats(devices: Device[]): DeviceStats {
  const s: DeviceStats = { total: 0, computers: 0, servers: 0, network: 0, online: 0, warning: 0, offline: 0, unknown: 0, spare: 0, attention: 0 }
  for (const d of devices) {
    s.total++
    const group = CATEGORY_GROUP[d.category]
    if (group === 'computer') s.computers++
    else if (group === 'server') s.servers++
    else if (group === 'network') s.network++
    if (d.lifecycle === 'spare') s.spare++
    else s[d.status]++
    if (requiresAttention(d)) s.attention++
  }
  return s
}

const CRITICAL_GROUPS = new Set(['server', 'network', 'power'])

/** Room health: offline infrastructure is critical, any other issue needs attention. */
export function roomStatus(devices: Device[]): RoomStatus {
  if (devices.length === 0) return 'no-equipment'
  let attention = false
  for (const d of devices) {
    if (d.status === 'offline' && CRITICAL_GROUPS.has(CATEGORY_GROUP[d.category])) return 'critical'
    if (d.lifecycle !== 'spare' && d.status !== 'online') attention = true
  }
  return attention ? 'attention' : 'operational'
}

export type WarrantyState = 'active' | 'expiring' | 'expired'

export function warrantyState(device: Device, now = new Date()): { state: WarrantyState; days: number } {
  const days = Math.round((Date.parse(device.warrantyExpiration) - now.getTime()) / 86_400_000)
  return { state: days < 0 ? 'expired' : days <= 90 ? 'expiring' : 'active', days }
}

/* ------------------------------------------------------------------ */
/* Filters                                                              */
/* ------------------------------------------------------------------ */

export interface DeviceFilters {
  categories: DeviceCategory[]
  statuses: DeviceStatus[]
  roomId: string | null
}

export const EMPTY_FILTERS: DeviceFilters = { categories: [], statuses: [], roomId: null }

export function hasActiveFilters(f: DeviceFilters): boolean {
  return f.categories.length > 0 || f.statuses.length > 0 || f.roomId !== null
}

export function matchesFilters(device: Device, f: DeviceFilters): boolean {
  if (f.categories.length > 0 && !f.categories.includes(device.category)) return false
  if (f.statuses.length > 0 && !f.statuses.includes(device.status)) return false
  if (f.roomId !== null && device.roomId !== f.roomId) return false
  return true
}

/* ------------------------------------------------------------------ */
/* Search                                                               */
/* ------------------------------------------------------------------ */

export type SearchField = 'name' | 'assetTag' | 'ipAddress' | 'assignedUser' | 'serialNumber' | 'macAddress' | 'model' | 'category'

export interface SearchHit {
  device: Device
  field: SearchField
  score: number
}

const SEARCH_FIELDS: { field: SearchField; weight: number }[] = [
  { field: 'assetTag', weight: 6 },
  { field: 'name', weight: 5 },
  { field: 'ipAddress', weight: 5 },
  { field: 'assignedUser', weight: 4 },
  { field: 'serialNumber', weight: 3 },
  { field: 'macAddress', weight: 2 },
  { field: 'model', weight: 1 },
  { field: 'category', weight: 0 },
]

export const SEARCH_FIELD_LABEL: Record<SearchField, string> = {
  name: 'Name',
  assetTag: 'Asset ID',
  ipAddress: 'IP address',
  assignedUser: 'User',
  serialNumber: 'Serial',
  macAddress: 'MAC',
  model: 'Model',
  category: 'Type',
}

/** Case-insensitive search; exact and prefix matches rank above substring matches. */
export function searchDevices(devices: Device[], query: string, limit = 12): SearchHit[] {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  const hits: SearchHit[] = []
  for (const device of devices) {
    let best: SearchHit | null = null
    for (const { field, weight } of SEARCH_FIELDS) {
      const value = (field === 'category' ? CATEGORY_LABEL[device.category] : device[field])?.toLowerCase()
      if (!value) continue
      const idx = value.indexOf(q)
      if (idx < 0) continue
      const quality = value === q ? 3 : idx === 0 || value[idx - 1] === ' ' || value[idx - 1] === '.' || value[idx - 1] === '-' ? 2 : 1
      const score = quality * 10 + weight
      if (!best || score > best.score) best = { device, field, score }
    }
    if (best) hits.push(best)
  }
  return hits.sort((a, b) => b.score - a.score || a.device.name.localeCompare(b.device.name)).slice(0, limit)
}

/** Rooms by name, room number, location ID or type; prefix matches rank first. */
export function searchRooms(rooms: Room[], query: string, typeLabel: (room: Room) => string, limit = 5): Room[] {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  const scored: { room: Room; score: number }[] = []
  for (const room of rooms) {
    const fields = [room.name, room.number, room.locationCode, typeLabel(room)].map((v) => v.toLowerCase())
    let score = 0
    for (const value of fields) {
      const idx = value.indexOf(q)
      if (idx < 0) continue
      score = Math.max(score, value === q ? 3 : idx === 0 || value[idx - 1] === ' ' ? 2 : 1)
    }
    if (score > 0) scored.push({ room, score: score * 10 + Math.min(room.deviceIds.length, 9) })
  }
  return scored
    .sort((a, b) => b.score - a.score || a.room.number.localeCompare(b.room.number, undefined, { numeric: true }))
    .slice(0, limit)
    .map((s) => s.room)
}
