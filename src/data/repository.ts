/**
 * Asset repository — the single seam between the UI and the data source.
 *
 * The app only talks to `AssetRepository`. Today it is backed by the generated
 * in-memory demo dataset; connecting a real IT asset-management system means
 * providing another implementation of this interface (e.g. fetching from
 * `VITE_ASSET_API_URL`) without touching UI or 3D code.
 */
import type { Building, Device, DevicePlacement, Fixture, Floor, Room } from '../domain/types'
import { generateDataset, type Dataset } from './seed/generate'

export interface AssetRepository {
  buildings(): Building[]
  building(id: string): Building | undefined
  floors(buildingId: string): Floor[]
  floor(id: string): Floor | undefined
  rooms(floorId: string): Room[]
  room(id: string): Room | undefined
  devices(): Device[]
  devicesOnFloor(floorId: string): Device[]
  devicesInRoom(roomId: string): Device[]
  device(id: string): Device | undefined
  fixtures(floorId: string): Fixture[]
  fixture(id: string): Fixture | undefined
  placement(deviceId: string): DevicePlacement | undefined
}

class InMemoryAssetRepository implements AssetRepository {
  private readonly buildingById: Map<string, Building>
  private readonly floorById: Map<string, Floor>
  private readonly roomById: Map<string, Room>
  private readonly deviceById: Map<string, Device>
  private readonly fixtureById: Map<string, Fixture>
  private readonly placementByDevice: Map<string, DevicePlacement>
  private readonly roomsByFloor = new Map<string, Room[]>()
  private readonly devicesByFloor = new Map<string, Device[]>()
  private readonly fixturesByFloor = new Map<string, Fixture[]>()

  private readonly data: Dataset

  constructor(data: Dataset) {
    this.data = data
    this.buildingById = new Map(data.buildings.map((b) => [b.id, b]))
    this.floorById = new Map(data.floors.map((f) => [f.id, f]))
    this.roomById = new Map(data.rooms.map((r) => [r.id, r]))
    this.deviceById = new Map(data.devices.map((d) => [d.id, d]))
    this.fixtureById = new Map(data.fixtures.map((f) => [f.id, f]))
    this.placementByDevice = new Map(data.placements.map((p) => [p.deviceId, p]))

    const push = <T>(map: Map<string, T[]>, key: string, value: T) => {
      const list = map.get(key)
      if (list) list.push(value)
      else map.set(key, [value])
    }
    for (const room of data.rooms) push(this.roomsByFloor, room.floorId, room)
    for (const device of data.devices) push(this.devicesByFloor, this.roomById.get(device.roomId)!.floorId, device)
    for (const fixture of data.fixtures) push(this.fixturesByFloor, this.roomById.get(fixture.roomId)!.floorId, fixture)
  }

  buildings() {
    return this.data.buildings
  }
  building(id: string) {
    return this.buildingById.get(id)
  }
  floors(buildingId: string) {
    return this.data.floors.filter((f) => f.buildingId === buildingId).sort((a, b) => b.level - a.level)
  }
  floor(id: string) {
    return this.floorById.get(id)
  }
  rooms(floorId: string) {
    return this.roomsByFloor.get(floorId) ?? []
  }
  room(id: string) {
    return this.roomById.get(id)
  }
  devices() {
    return this.data.devices
  }
  devicesOnFloor(floorId: string) {
    return this.devicesByFloor.get(floorId) ?? []
  }
  devicesInRoom(roomId: string) {
    const room = this.roomById.get(roomId)
    return room ? room.deviceIds.map((id) => this.deviceById.get(id)!) : []
  }
  device(id: string) {
    return this.deviceById.get(id)
  }
  fixtures(floorId: string) {
    return this.fixturesByFloor.get(floorId) ?? []
  }
  fixture(id: string) {
    return this.fixtureById.get(id)
  }
  placement(deviceId: string) {
    return this.placementByDevice.get(deviceId)
  }
}

export const repository: AssetRepository = new InMemoryAssetRepository(generateDataset())
