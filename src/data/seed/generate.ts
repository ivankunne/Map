/**
 * Builds the demo dataset: rooms from the space programme, fixtures placed
 * inside the real room polygons, and devices with consistent identifiers,
 * network addresses and lifecycle dates. Deterministic — same output on
 * every load.
 */
import type {
  Building,
  Device,
  DeviceCategory,
  DevicePlacement,
  DeviceStatus,
  Fixture,
  FixtureKind,
  Floor,
  Room,
  RoomType,
  Vec2,
} from '../../domain/types'
import { getLayout } from '../layout/layouts'
import { CATALOG, macAddress, serialNumber, type CatalogModel } from './catalog'
import { createPeoplePool } from './people'
import { BUILDINGS, defaultProgram } from './program'
import { createRng, type Rng } from './random'
import { RoomPlanner, type Spot } from './planner'

export interface Dataset {
  buildings: Building[]
  floors: Floor[]
  rooms: Room[]
  devices: Device[]
  fixtures: Fixture[]
  placements: DevicePlacement[]
}

/* ------------------------------------------------------------------ */
/* Lifecycle & status                                                   */
/* ------------------------------------------------------------------ */

const DAY = 86_400_000
const PURCHASE_FROM = Date.UTC(2019, 2, 1)
const PURCHASE_TO = Date.UTC(2025, 10, 30)
const MAINTENANCE_FROM = Date.UTC(2025, 5, 1)
const MAINTENANCE_TO = Date.UTC(2026, 10, 30)

const iso = (t: number) => new Date(t).toISOString().slice(0, 10)
const randomDate = (rng: Rng, from: number, to: number) => from + Math.floor(rng.next() * ((to - from) / DAY)) * DAY
const addYears = (t: number, years: number) => {
  const d = new Date(t)
  d.setUTCFullYear(d.getUTCFullYear() + years)
  return d.getTime()
}

/** [online, warning, offline] cumulative probabilities; remainder is unknown. */
const STATUS_ODDS: Record<DeviceCategory, [number, number, number]> = {
  desktop: [0.84, 0.91, 0.96],
  laptop: [0.8, 0.88, 0.95],
  monitor: [0.93, 0.96, 1],
  server: [0.86, 0.97, 1],
  storage: [0.85, 1, 1],
  switch: [0.9, 1, 1],
  router: [0.95, 1, 1],
  firewall: [0.92, 1, 1],
  'access-point': [0.82, 0.92, 1],
  printer: [0.7, 0.9, 1],
  ups: [0.85, 1, 1],
  display: [0.86, 0.93, 1],
  conference: [0.86, 0.93, 1],
}

const WARNING_NOTES: Partial<Record<DeviceCategory, string[]>> = {
  desktop: ['Disk usage above 92 %.', 'Pending reboot for cumulative update (14 days).', 'BitLocker recovery triggered after BIOS update.'],
  laptop: ['Battery health at 61 % — replacement recommended.', 'Encryption compliance check failing in Intune.'],
  monitor: ['Intermittent signal loss on DisplayPort input.'],
  server: ['Predictive failure on disk 3 — replacement drive ordered (INC-48213).', 'Corrected ECC memory errors above threshold on DIMM B2.'],
  storage: ['Aggregate aggr1 at 87 % capacity.', 'One controller running on degraded fan.'],
  switch: ['PSU 2 failed — running on a single power supply.', 'Port 1/0/14 flapping; cable check scheduled.'],
  router: ['BGP session to ISP-2 flapped 4× in 24 h.'],
  firewall: ['HA peer not synchronised for 3 h.', 'Licence renewal due within 30 days.'],
  'access-point': ['High channel utilisation (78 %) on 5 GHz.', 'Running firmware two releases behind baseline.'],
  printer: ['Toner cyan below 5 %.', 'Paper jam reported in tray 2.', 'Maintenance kit due (fuser at 96 %).'],
  ups: ['Battery self-test failed — replacement battery due.', 'Runtime below 10 minutes at current load.'],
  display: ['Firmware update available — schedule outside meeting hours.'],
  conference: ['Camera firmware mismatch with room controller.'],
}

const OFFLINE_NOTES: Partial<Record<DeviceCategory, string[]>> = {
  desktop: ['Not seen on the network for 9 days.', 'Power supply failure — swap scheduled.'],
  laptop: ['Reported lost — remote wipe queued.', 'Not checked in for 21 days.'],
  monitor: ['No power — PSU failure.'],
  server: ['Powered off — awaiting replacement PSU (RMA 77120).'],
  'access-point': ['PoE port disabled after power event; re-enable on access switch.'],
  printer: ['Fuser error 50.2 — service engineer booked.'],
  display: ['No signal — HDMI-CEC power issue.'],
  conference: ['Unreachable after network change; re-provisioning required.'],
}

const UNKNOWN_NOTE = 'No telemetry received for 14+ days; monitoring agent may be missing.'

function pickStatus(category: DeviceCategory, rng: Rng): DeviceStatus {
  const [on, warn, off] = STATUS_ODDS[category]
  const p = rng.next()
  if (p < on) return 'online'
  if (p < warn) return 'warning'
  if (p < off) return 'offline'
  return 'unknown'
}

/* ------------------------------------------------------------------ */
/* Network addressing                                                   */
/* ------------------------------------------------------------------ */

type Pool = 'mgmt' | 'server' | 'storage' | 'av' | 'ap' | `client-${number}` | `wifi-${number}`

function poolPrefix(pool: Pool): string {
  if (pool === 'mgmt') return '10.10.1'
  if (pool === 'server') return '10.10.10'
  if (pool === 'storage') return '10.10.11'
  if (pool === 'av') return '10.10.40'
  if (pool === 'ap') return '10.10.50'
  const [kind, level] = pool.split('-')
  return kind === 'client' ? `10.10.${20 + Number(level)}` : `10.10.${30 + Number(level)}`
}

/* ------------------------------------------------------------------ */
/* Generator                                                            */
/* ------------------------------------------------------------------ */

const NAME_PREFIX: Record<DeviceCategory, string> = {
  desktop: 'WS',
  laptop: 'LT',
  monitor: 'MON',
  server: 'SRV',
  storage: 'NAS',
  switch: 'SW',
  router: 'RTR',
  firewall: 'FW',
  'access-point': 'AP',
  printer: 'PRN',
  ups: 'UPS',
  display: 'DSP',
  conference: 'VC',
}

interface DeviceSpec {
  category: DeviceCategory
  lifecycle?: 'deployed' | 'spare'
  name?: string
  pool?: Pool | null
  assignedUser?: string
  os?: string
  notes?: string
  status?: DeviceStatus
}

interface RackItem extends DeviceSpec {
  u: number
}

class Generator {
  readonly data: Dataset = { buildings: [], floors: [], rooms: [], devices: [], fixtures: [], placements: [] }
  private rng = createRng('it-infrastructure-demo')
  private people = createPeoplePool(createRng('people'))
  private assetSeq = 0
  private fixtureSeq = 0
  private pools = new Map<string, number>()
  private names = new Map<string, number>()

  private nextName(category: DeviceCategory, floorCode: string): string {
    const key = `${category}-${floorCode}`
    const n = (this.names.get(key) ?? 0) + 1
    this.names.set(key, n)
    return `${NAME_PREFIX[category]}-${floorCode}-${String(n).padStart(3, '0')}`
  }

  private nextIp(pool: Pool): string {
    const n = (this.pools.get(pool) ?? 10) + 1
    this.pools.set(pool, n)
    return `${poolPrefix(pool)}.${n}`
  }

  private defaultPool(category: DeviceCategory, level: number): Pool | null {
    switch (category) {
      case 'desktop':
        return `client-${level}`
      case 'laptop':
        return `wifi-${level}`
      case 'server':
        return 'server'
      case 'storage':
        return 'storage'
      case 'switch':
      case 'router':
      case 'firewall':
      case 'ups':
        return 'mgmt'
      case 'access-point':
        return 'ap'
      case 'printer':
      case 'display':
      case 'conference':
        return 'av'
      default:
        return null
    }
  }

  private defaultOwner(category: DeviceCategory, room: Room): string | undefined {
    switch (category) {
      case 'server':
      case 'storage':
      case 'ups':
        return 'Infrastructure team'
      case 'switch':
      case 'router':
      case 'firewall':
      case 'access-point':
        return 'Network team'
      case 'printer':
        return `Shared — ${room.name}`
      case 'display':
      case 'conference':
        return 'Facilities'
      default:
        return undefined
    }
  }

  addDevice(room: Room, floor: Floor, floorCode: string, spec: DeviceSpec, fixture: Fixture, slot: string | number): Device {
    const rng = this.rng
    const model: CatalogModel = rng.pick(CATALOG[spec.category])
    const purchase = randomDate(rng, PURCHASE_FROM, PURCHASE_TO)
    const maintenance = Math.max(purchase + 30 * DAY, randomDate(rng, MAINTENANCE_FROM, MAINTENANCE_TO))
    const status = spec.status ?? pickStatus(spec.category, rng)
    const pool = spec.pool === undefined ? this.defaultPool(spec.category, floor.level) : spec.pool
    const networked = pool !== null
    const name = spec.name ?? this.nextName(spec.category, floorCode)

    let notes = spec.notes
    if (status === 'warning') notes = rng.pick(WARNING_NOTES[spec.category] ?? ['Health check reported a warning.'])
    if (status === 'offline') notes = rng.pick(OFFLINE_NOTES[spec.category] ?? ['Device unreachable.'])
    if (status === 'unknown' && !spec.status) notes = UNKNOWN_NOTE

    this.assetSeq += 1
    const assetTag = `IT-${String(this.assetSeq).padStart(4, '0')}`
    const device: Device = {
      id: `dev-${String(this.assetSeq).padStart(4, '0')}`,
      assetTag,
      name,
      category: spec.category,
      manufacturer: model.manufacturer,
      model: model.model,
      serialNumber: serialNumber(model.manufacturer, rng),
      hostname: networked ? `${name.toLowerCase()}.dijklander.local` : undefined,
      ipAddress: networked ? this.nextIp(pool) : undefined,
      macAddress: networked ? macAddress(model.manufacturer, rng) : undefined,
      operatingSystem: spec.os ?? (model.os ? rng.pick(model.os) : undefined),
      firmware: model.firmware ? rng.pick(model.firmware) : undefined,
      assignedUser: spec.assignedUser ?? this.defaultOwner(spec.category, room),
      roomId: room.id,
      status,
      lifecycle: spec.lifecycle ?? 'deployed',
      purchaseDate: iso(purchase),
      warrantyExpiration: iso(addYears(purchase, model.warrantyYears)),
      lastMaintenance: iso(maintenance),
      notes,
    }
    this.data.devices.push(device)
    room.deviceIds.push(device.id)
    this.data.placements.push({ deviceId: device.id, fixtureId: fixture.id, slot })
    return device
  }

  addFixture(room: Room, kind: FixtureKind, spot: Spot, size?: Vec2): Fixture {
    this.fixtureSeq += 1
    const fixture: Fixture = {
      id: `fx-${String(this.fixtureSeq).padStart(4, '0')}`,
      roomId: room.id,
      kind,
      position: [Math.round(spot.pos[0] * 1000) / 1000, Math.round(spot.pos[1] * 1000) / 1000],
      rotation: spot.rotation,
      size,
    }
    this.data.fixtures.push(fixture)
    return fixture
  }

  run(): Dataset {
    for (const b of BUILDINGS) {
      this.data.buildings.push({
        id: b.id,
        code: b.code,
        name: b.name,
        address: b.address,
        city: b.city,
        floorIds: b.floors.map((f) => f.id),
        hasFloorplan: b.floors.length > 0,
      })
      for (const f of b.floors) {
        const floor: Floor = {
          id: f.id,
          buildingId: b.id,
          level: f.level,
          name: `Floor ${f.level}`,
          layoutId: f.layoutId,
          layoutNote: f.layoutNote,
        }
        this.data.floors.push(floor)
        this.populateFloor(b.code, floor, f.rooms)
      }
    }
    return this.data
  }

  private populateFloor(buildingCode: string, floor: Floor, programme: Record<string, { name: string; type: RoomType; description?: string }>) {
    const layout = getLayout(floor.layoutId)
    const floorCode = `${buildingCode}${floor.level}`
    const unitIndex = new Map<string, number>()

    for (const shapeId of layout.roomOrder) {
      const shape = layout.rooms[shapeId]
      const program = programme[shapeId] ?? defaultProgram(shape.planLabel, shape.unit, shapeId)
      const idx = (unitIndex.get(shape.unit) ?? 0) + 1
      unitIndex.set(shape.unit, idx)
      const seq = String(idx).padStart(2, '0')
      const room: Room = {
        id: `${floor.id}-${shapeId}`,
        floorId: floor.id,
        number: `${floor.level}.${shape.unit}.${seq}`,
        locationCode: `LOC-${buildingCode}${String(floor.level).padStart(2, '0')}-${shape.unit}-${seq}`,
        name: program.name,
        type: program.type,
        description: program.description ?? defaultDescription(program.type),
        shapeId,
        planReference: { unit: shape.unit, label: shape.planLabel, area: shape.planArea },
        deviceIds: [],
      }
      this.data.rooms.push(room)
      this.equip(room, floor, floorCode, new RoomPlanner(shape, layout.outline))
    }
  }

  /* ---------------------------------------------------------------- */
  /* Room equipment programmes                                          */
  /* ---------------------------------------------------------------- */

  private equip(room: Room, floor: Floor, code: string, planner: RoomPlanner) {
    const rng = this.rng
    const area = planner.shape.area
    const add = (spec: DeviceSpec, fixture: Fixture, slot: string | number) => this.addDevice(room, floor, code, spec, fixture, slot)

    const ceilingAp = () => {
      const fx = this.addFixture(room, 'ceiling', { pos: planner.shape.anchor, rotation: 0 })
      add({ category: 'access-point' }, fx, 0)
    }
    const printer = () => {
      const spot = planner.corner(0.45)
      if (spot) add({ category: 'printer' }, this.addFixture(room, 'pad', spot), 0)
    }
    const desks = (max: number, kit: (rng: Rng) => DeviceCategory[]) => {
      for (const spot of planner.deskGrid(max)) {
        const fx = this.addFixture(room, 'desk', spot, [1.4, 0.7])
        const user = this.people.next()
        const items = kit(rng)
        let monitors = 0
        for (const category of items) {
          const slot = category === 'monitor' ? `monitor-${++monitors}` : category === 'laptop' ? 'laptop' : 'tower'
          add({ category, assignedUser: user }, fx, slot)
        }
      }
    }

    switch (room.type) {
      case 'server-room':
        this.equipServerRoom(room, floor, code, planner)
        break
      case 'network-closet': {
        const [spot] = planner.alongWall(1, { spacing: 0.7, inset: 0.3, r: 0.3, wallClearance: 0.26 })
        if (!spot) break
        const fx = this.addFixture(room, 'wall-rack', spot, [0.6, 0.45])
        add({ category: 'ups', name: `UPS-${code}-${planner.shape.unit}` }, fx, 1)
        add({ category: 'switch', name: `SW-${code}-${planner.shape.unit}-01`, notes: 'Access switch — uplinks to core pair.' }, fx, 8)
        if (area > 3) add({ category: 'switch', name: `SW-${code}-${planner.shape.unit}-02`, notes: 'Access switch — PoE for APs and phones.' }, fx, 10)
        break
      }
      case 'it-office':
        desks(Math.max(1, Math.round(area / 4.5)), (r) => (r.chance(0.65) ? ['desktop', 'monitor', 'monitor'] : ['laptop', 'monitor', 'monitor']))
        if (area > 12) printer()
        ceilingAp()
        break
      case 'open-office':
        desks(Math.max(2, Math.round(area / 4.2)), (r) => (r.chance(0.55) ? ['desktop', 'monitor'] : r.chance(0.5) ? ['laptop', 'monitor'] : ['laptop', 'monitor', 'monitor']))
        if (area > 14) printer()
        ceilingAp()
        if (area > 26) ceilingAp()
        break
      case 'office':
        desks(area > 9 ? 2 : 1, (r) => (r.chance(0.7) ? ['laptop', 'monitor'] : ['desktop', 'monitor']))
        break
      case 'reception': {
        desks(2, () => ['desktop', 'monitor'])
        printer()
        const wall = planner.alongWall(1, { spacing: 1.4, inset: 0.12, r: 0.3, wallClearance: 0.08 })
        if (wall[0]) add({ category: 'display', notes: 'Visitor information screen.' }, this.addFixture(room, 'wall-mount', wall[0]), 'screen')
        ceilingAp()
        break
      }
      case 'meeting-room': {
        const table = planner.table()
        if (table) {
          this.addFixture(room, 'meeting-table', table.spot, table.size)
          const wall = planner.wallFacing(table.spot)
          if (wall) {
            const mount = this.addFixture(room, 'wall-mount', wall)
            add({ category: 'display' }, mount, 'screen')
            if (area > 7) add({ category: 'conference' }, mount, 'bar')
          }
        }
        if (area > 9) ceilingAp()
        break
      }
      case 'utility': {
        const count = area > 5 ? 2 : 1
        for (let i = 0; i < count; i++) printer()
        break
      }
      case 'storage': {
        const shelves = planner.alongWall(area > 6 ? 2 : 1, { spacing: 1.3, inset: 0.28, r: 0.6, wallClearance: 0.24 })
        for (const spot of shelves) {
          const fx = this.addFixture(room, 'shelf', spot, [1.2, 0.45])
          const stock: DeviceCategory[] = ['laptop', 'monitor', 'laptop', 'desktop', 'monitor', 'switch']
          const n = rng.int(3, 5)
          for (let i = 0; i < n; i++) {
            add(
              { category: stock[i], pool: null, status: 'unknown', lifecycle: 'spare', assignedUser: 'Unassigned (spare pool)', notes: 'In storage — spare pool, not deployed.' },
              fx,
              i,
            )
          }
        }
        break
      }
      case 'pantry':
        if (area > 9) {
          const wall = planner.alongWall(1, { spacing: 1.4, inset: 0.12, r: 0.3, wallClearance: 0.08 })
          if (wall[0]) add({ category: 'display', notes: 'Digital signage — company news and room bookings.' }, this.addFixture(room, 'wall-mount', wall[0]), 'screen')
          ceilingAp()
        }
        break
      case 'circulation':
        if (planner.shape.planLabel === 'gang' && area > 5.5) ceilingAp()
        break
      case 'sanitary':
        break
    }
  }

  private equipServerRoom(room: Room, floor: Floor, code: string, planner: RoomPlanner) {
    const primary = floor.level === 3
    const racks: RackItem[][] = primary
      ? [
          [
            { category: 'ups', u: 1 },
            { category: 'switch', name: `SW-${code}-CORE-01`, u: 15, notes: 'Core switch (stack member 1).' },
            { category: 'switch', name: `SW-${code}-CORE-02`, u: 16, notes: 'Core switch (stack member 2).' },
            { category: 'router', name: 'RTR-A-EDGE-01', u: 18, notes: 'WAN edge — dual ISP uplinks.' },
            { category: 'firewall', name: 'FW-A-01', u: 20, notes: 'Perimeter firewall, HA primary.' },
            { category: 'firewall', name: 'FW-A-02', u: 21, notes: 'Perimeter firewall, HA secondary.' },
          ],
          [
            { category: 'ups', u: 1 },
            { category: 'server', name: 'ESX-A3-01', u: 4, os: 'VMware ESXi 8.0 U3', notes: 'Hypervisor node in cluster CL-A (14 VMs).' },
            { category: 'server', name: 'ESX-A3-02', u: 6, os: 'VMware ESXi 8.0 U3', notes: 'Hypervisor node in cluster CL-A (12 VMs).' },
            { category: 'server', name: 'ESX-A3-03', u: 8, os: 'VMware ESXi 8.0 U3', notes: 'Hypervisor node in cluster CL-A (11 VMs).' },
            { category: 'storage', name: 'SAN-A3-01', u: 12, notes: 'Primary block storage for cluster CL-A.' },
            { category: 'switch', name: `SW-${code}-TOR-01`, u: 20, notes: 'Top-of-rack switch, 25 GbE.' },
          ],
          [
            { category: 'ups', u: 1 },
            { category: 'server', name: 'DC-A-01', u: 4, os: 'Windows Server 2022 Datacenter', notes: 'Domain controller, DNS and DHCP.' },
            { category: 'server', name: 'FILE-A-01', u: 6, os: 'Windows Server 2022 Datacenter', notes: 'File server — departmental shares (DFS).' },
            { category: 'server', name: 'SQL-A-01', u: 8, os: 'Windows Server 2022 Datacenter', notes: 'SQL Server 2022 — ERP and HR databases.' },
            { category: 'server', name: 'BKP-A-01', u: 10, os: 'Windows Server 2022 Standard', notes: 'Veeam backup repository; nightly jobs at 22:00.' },
            { category: 'storage', name: 'NAS-A3-01', u: 13, notes: 'Backup target and archive.' },
          ],
        ]
      : [
          [
            { category: 'ups', u: 1 },
            { category: 'switch', name: `SW-${code}-CORE-01`, u: 20, notes: 'Distribution switch for the data room.' },
            { category: 'server', name: 'REPL-A2-01', u: 4, os: 'Ubuntu Server 24.04 LTS', notes: 'Replication target for cluster CL-A.' },
            { category: 'server', name: 'BKP-A2-01', u: 6, os: 'Windows Server 2022 Standard', notes: 'Off-site copy jobs (Veeam).' },
            { category: 'storage', name: 'NAS-A2-01', u: 9, notes: 'Immutable backup repository.' },
          ],
          [
            { category: 'ups', u: 1 },
            { category: 'server', name: 'ESX-A2-01', u: 4, os: 'VMware ESXi 8.0 U3', notes: 'DR cluster node (warm standby).' },
            { category: 'server', name: 'ESX-A2-02', u: 6, os: 'VMware ESXi 8.0 U3', notes: 'DR cluster node (warm standby).' },
            { category: 'storage', name: 'SAN-A2-01', u: 9, notes: 'DR block storage.' },
            { category: 'switch', name: `SW-${code}-TOR-01`, u: 20, notes: 'Top-of-rack switch.' },
          ],
          [
            { category: 'ups', u: 1 },
            { category: 'server', name: 'NMS-A2-01', u: 4, os: 'Ubuntu Server 24.04 LTS', notes: 'Monitoring stack (Zabbix, Grafana).' },
            { category: 'server', name: 'LOG-A2-01', u: 6, os: 'Ubuntu Server 24.04 LTS', notes: 'Central log collection (Graylog).' },
          ],
        ]

    const spots = planner.alongWall(racks.length, { spacing: 0.72, inset: 0.55, r: 0.36, wallClearance: 0.45 })
    spots.forEach((spot, i) => {
      const fx = this.addFixture(room, 'rack', spot, [0.6, 1.0])
      for (const item of racks[i]) {
        const name = item.category === 'ups' ? `UPS-${code}-R${i + 1}` : item.name
        this.addDevice(room, floor, code, { ...item, name }, fx, item.u)
      }
    })
  }
}

function defaultDescription(type: RoomType): string {
  switch (type) {
    case 'server-room':
      return 'Server room.'
    case 'network-closet':
      return 'Technical room with access switching.'
    case 'meeting-room':
      return 'Bookable meeting room.'
    case 'office':
      return 'Private office.'
    case 'open-office':
      return 'Open-plan workspace.'
    case 'it-office':
      return 'IT department workspace.'
    case 'storage':
      return 'Storage room.'
    case 'pantry':
      return 'Kitchenette and break area.'
    case 'utility':
      return 'Shared printing and supplies.'
    case 'reception':
      return 'Reception area.'
    case 'circulation':
      return 'Circulation space.'
    case 'sanitary':
      return 'Sanitary facilities.'
  }
}

export function generateDataset(): Dataset {
  return new Generator().run()
}
