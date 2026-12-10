import type { Device } from '../../domain/types'

/** Secondary numbers shown under the stat cards. */
export function statsDetail(devices: Device[]) {
  const rooms = new Set<string>()
  let desktops = 0
  let laptops = 0
  let storage = 0
  let accessPoints = 0
  for (const d of devices) {
    rooms.add(d.roomId)
    if (d.category === 'desktop') desktops++
    else if (d.category === 'laptop') laptops++
    else if (d.category === 'storage') storage++
    else if (d.category === 'access-point') accessPoints++
  }
  return { desktops, laptops, storage, accessPoints, equippedRooms: rooms.size }
}
