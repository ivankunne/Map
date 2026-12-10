import { Boxes, LayoutDashboard, Map, MapPin, Network, Server, Settings, Wrench, type LucideIcon } from 'lucide-react'
import type { ViewId } from './store/appStore'

export interface NavItem {
  id: ViewId
  label: string
  icon: LucideIcon
  /** Planned modules render a placeholder that describes the intended scope. */
  planned?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'floorplan', label: 'Floorplan', icon: Map },
  { id: 'devices', label: 'Devices', icon: Boxes },
  { id: 'servers', label: 'Servers', icon: Server },
  { id: 'network', label: 'Network', icon: Network },
  { id: 'locations', label: 'Locations', icon: MapPin },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench, planned: true },
  { id: 'settings', label: 'Settings', icon: Settings, planned: true },
]

export const VIEW_IDS = NAV_ITEMS.map((n) => n.id)

export function viewFromHash(hash: string): ViewId | null {
  const id = hash.replace(/^#\/?/, '') as ViewId
  return VIEW_IDS.includes(id) ? id : null
}
