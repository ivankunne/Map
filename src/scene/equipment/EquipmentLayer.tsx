import type { ThreeEvent } from '@react-three/fiber'
import { memo, useMemo } from 'react'
import { matchesFilters, type DeviceFilters } from '../../domain/insights'
import type { Device, DevicePlacement, DeviceStatus, Fixture } from '../../domain/types'
import { useAppStore, type WallsMode } from '../../store/appStore'
import { useMaterials } from '../materials'
import { DESK_TOP, RACK_BASE, RACK_U, SHELF_LEVELS, WALL_RACK_BASE } from './dimensions'
import { Desk, DeviceModel, MeetingTable, Rack, Shelf, type VisualState } from './models'

type Vec3 = [number, number, number]

interface Mounted {
  device: Device
  slot: DevicePlacement['slot']
}

const AP_HEIGHT: Record<WallsMode, number> = { full: 2.45, cutaway: 1.45, hidden: 0.9 }
const FIXTURE_TOP: Record<Fixture['kind'], number> = {
  desk: 1.25,
  rack: 2.0,
  'wall-rack': 1.45,
  'meeting-table': 1.0,
  'wall-mount': 1.75,
  shelf: 1.7,
  pad: 1.15,
  ceiling: 0,
}
const CLICK_TOLERANCE_PX = 5
const SEVERITY: Record<DeviceStatus, number> = { online: 0, unknown: 1, warning: 2, offline: 3 }

/** Position of a device inside its fixture's local space. */
function slotTransform(fixture: Fixture, mounted: Mounted, siblings: Mounted[], wallsMode: WallsMode): { position: Vec3; scaleZ?: number } {
  const { slot } = mounted
  switch (fixture.kind) {
    case 'desk': {
      const monitors = siblings.filter((s) => s.device.category === 'monitor').length
      const hasTower = siblings.some((s) => s.device.category === 'desktop')
      if (slot === 'tower') return { position: [0.6, DESK_TOP, -0.12] }
      if (slot === 'laptop') return { position: [-0.42, DESK_TOP, 0.08] }
      const index = Number(String(slot).split('-')[1] ?? 1) - 1
      const xs = monitors >= 2 ? (hasTower ? [-0.38, 0.2] : [-0.31, 0.31]) : [hasTower ? -0.05 : 0.18]
      return { position: [xs[index] ?? 0, DESK_TOP, -0.2] }
    }
    case 'rack':
      return { position: [0, RACK_BASE + (Number(slot) - 1) * RACK_U, 0.06] }
    case 'wall-rack':
      return { position: [0, WALL_RACK_BASE + (Number(slot) - 1) * RACK_U, 0.02], scaleZ: 0.5 }
    case 'shelf': {
      const i = Number(slot)
      return { position: [-0.36 + Math.floor(i / 3) * 0.5, SHELF_LEVELS[i % 3] + 0.0125, 0] }
    }
    case 'ceiling':
      return { position: [0, AP_HEIGHT[wallsMode], 0] }
    default:
      return { position: [0, 0, 0] }
  }
}

interface DeviceNodeProps {
  device: Device
  position: Vec3
  scaleZ?: number
  context: 'rack' | 'shelf' | 'free'
  matches: boolean
}

const stop = (e: ThreeEvent<PointerEvent>) => e.stopPropagation()

const DeviceNode = memo(function DeviceNode({ device, position, scaleZ, context, matches }: DeviceNodeProps) {
  const hovered = useAppStore((s) => s.hover?.kind === 'device' && s.hover.id === device.id)
  const selected = useAppStore((s) => s.selectedDeviceId === device.id)
  const setHover = useAppStore((s) => s.setHover)
  const selectDevice = useAppStore((s) => s.selectDevice)

  const deviceDetail = useAppStore((s) => s.deviceDetail)

  const state: VisualState = selected ? 'selected' : hovered ? 'hover' : matches ? 'normal' : 'ghost'
  // At overview zoom devices are a few pixels wide: let clicks fall through to the room instead.
  const interactive = selected || (matches && deviceDetail)

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (e.pointerType !== 'touch') setHover({ kind: 'device', id: device.id })
  }
  const onOut = () => {
    if (useAppStore.getState().hover?.id === device.id) setHover(null)
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > CLICK_TOLERANCE_PX) return
    selectDevice(device.id)
  }
  const onDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    selectDevice(device.id, { focus: true })
  }

  return (
    <group
      position={position}
      scale={scaleZ ? [1, 1, scaleZ] : undefined}
      name={`device:${device.id}`}
      {...(interactive ? { onPointerOver: onOver, onPointerMove: stop, onPointerOut: onOut, onClick, onDoubleClick } : {})}
    >
      <DeviceModel category={device.category} status={device.status} spare={device.lifecycle === 'spare'} context={context} state={state} />
    </group>
  )
})

function FixtureFurniture({ fixture }: { fixture: Fixture }) {
  switch (fixture.kind) {
    case 'desk':
      return <Desk />
    case 'rack':
      return <Rack units={24} base={RACK_BASE} />
    case 'wall-rack':
      return <Rack units={12} base={WALL_RACK_BASE} />
    case 'meeting-table':
      return <MeetingTable size={fixture.size ?? [1.6, 0.9]} />
    case 'shelf':
      return <Shelf />
    default:
      return null
  }
}

function StatusBeacon({ status, height }: { status: DeviceStatus; height: number }) {
  const m = useMaterials()
  return (
    <mesh position={[0, height + 0.32, 0]} material={m.status[status]}>
      <sphereGeometry args={[0.1, 16, 12]} />
    </mesh>
  )
}

function SelectionMarker({ height }: { height: number }) {
  const m = useMaterials()
  return (
    <group>
      <mesh position={[0, 0.03, 0]} rotation-x={-Math.PI / 2} material={m.accent}>
        <ringGeometry args={[0.78, 0.86, 48]} />
      </mesh>
      <mesh position={[0, height + 0.62, 0]} rotation-x={Math.PI} material={m.accent}>
        <coneGeometry args={[0.12, 0.28, 20]} />
      </mesh>
    </group>
  )
}

interface FixtureNodeProps {
  fixture: Fixture
  mounted: Mounted[]
  filters: DeviceFilters
  wallsMode: WallsMode
}

const FixtureNode = memo(function FixtureNode({ fixture, mounted, filters, wallsMode }: FixtureNodeProps) {
  const selectedHere = useAppStore((s) => mounted.some((m) => m.device.id === s.selectedDeviceId))
  const context = fixture.kind === 'rack' || fixture.kind === 'wall-rack' ? 'rack' : fixture.kind === 'shelf' ? 'shelf' : 'free'

  const worst = mounted
    .filter((m) => m.device.lifecycle !== 'spare' && matchesFilters(m.device, filters))
    .reduce<DeviceStatus>((acc, m) => (SEVERITY[m.device.status] > SEVERITY[acc] ? m.device.status : acc), 'online')
  const top = fixture.kind === 'ceiling' ? AP_HEIGHT[wallsMode] : FIXTURE_TOP[fixture.kind]

  return (
    <group position={[fixture.position[0], 0.02, fixture.position[1]]} rotation-y={fixture.rotation}>
      <FixtureFurniture fixture={fixture} />
      {mounted.map((m) => {
        const t = slotTransform(fixture, m, mounted, wallsMode)
        return <DeviceNode key={m.device.id} device={m.device} position={t.position} scaleZ={t.scaleZ} context={context} matches={matchesFilters(m.device, filters)} />
      })}
      {(worst === 'warning' || worst === 'offline') && <StatusBeacon status={worst} height={top} />}
      {selectedHere && <SelectionMarker height={top} />}
    </group>
  )
})

interface EquipmentLayerProps {
  fixtures: Fixture[]
  devicesByFixture: Map<string, Mounted[]>
}

export function EquipmentLayer({ fixtures, devicesByFixture }: EquipmentLayerProps) {
  const filters = useAppStore((s) => s.filters)
  const wallsMode = useAppStore((s) => s.wallsMode)
  const empty = useMemo<Mounted[]>(() => [], [])
  return (
    <group>
      {fixtures.map((fixture) => (
        <FixtureNode key={fixture.id} fixture={fixture} mounted={devicesByFixture.get(fixture.id) ?? empty} filters={filters} wallsMode={wallsMode} />
      ))}
    </group>
  )
}

export type { Mounted }
