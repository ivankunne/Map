import {
  BatteryCharging,
  Cable,
  HardDrive,
  Laptop,
  Monitor,
  PcCase,
  Printer,
  Router,
  Server,
  ShieldCheck,
  Tv,
  Video,
  Wifi,
  type LucideIcon,
} from 'lucide-react'
import type { DeviceCategory } from '../../domain/types'

export const CATEGORY_ICON: Record<DeviceCategory, LucideIcon> = {
  desktop: PcCase,
  laptop: Laptop,
  monitor: Monitor,
  server: Server,
  storage: HardDrive,
  switch: Cable,
  router: Router,
  firewall: ShieldCheck,
  'access-point': Wifi,
  printer: Printer,
  ups: BatteryCharging,
  display: Tv,
  conference: Video,
}

export function CategoryIcon({ category, className }: { category: DeviceCategory; className?: string }) {
  const Icon = CATEGORY_ICON[category]
  return <Icon className={className} aria-hidden="true" strokeWidth={1.75} />
}
