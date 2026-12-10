/**
 * Simplified, readable 3D models for furniture and equipment.
 * Units are metres; each model's origin is its base centre, front = +z.
 */
import type { Material } from 'three'
import type { DeviceCategory, DeviceStatus, Vec2 } from '../../domain/types'
import { useMaterials } from '../materials'
import { DESK_TOP, RACK_BASE, RACK_U, RACK_UNITS, SHELF_LEVELS } from './dimensions'

export type VisualState = 'normal' | 'hover' | 'selected' | 'ghost'

/* ------------------------------------------------------------------ */
/* Furniture (non-interactive)                                          */
/* ------------------------------------------------------------------ */

function Chair({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const m = useMaterials()
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position={[0, 0.02, 0]} material={m.deskLeg}>
        <cylinderGeometry args={[0.24, 0.24, 0.03, 16]} />
      </mesh>
      <mesh position={[0, 0.24, 0]} material={m.deskLeg}>
        <cylinderGeometry args={[0.025, 0.025, 0.42, 8]} />
      </mesh>
      <mesh position={[0, 0.47, 0]} material={m.chair} castShadow>
        <boxGeometry args={[0.46, 0.06, 0.46]} />
      </mesh>
      <mesh position={[0, 0.74, 0.22]} material={m.chair} castShadow>
        <boxGeometry args={[0.44, 0.46, 0.05]} />
      </mesh>
    </group>
  )
}

export function Desk() {
  const m = useMaterials()
  return (
    <group>
      <mesh position={[0, DESK_TOP - 0.015, 0]} material={m.desk} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.03, 0.7]} />
      </mesh>
      {[-0.67, 0.67].map((x) => (
        <mesh key={x} position={[x, (DESK_TOP - 0.03) / 2, 0]} material={m.deskLeg} castShadow>
          <boxGeometry args={[0.035, DESK_TOP - 0.03, 0.62]} />
        </mesh>
      ))}
      <Chair position={[0, 0, 0.62]} />
    </group>
  )
}

export function MeetingTable({ size }: { size: Vec2 }) {
  const m = useMaterials()
  const [length, width] = size
  const perSide = Math.max(1, Math.floor(length / 0.75))
  const chairs: [number, number, number, number][] = []
  for (let i = 0; i < perSide; i++) {
    const x = -length / 2 + (length / perSide) * (i + 0.5)
    chairs.push([x, 0, width / 2 + 0.34, 0], [x, 0, -width / 2 - 0.34, Math.PI])
  }
  return (
    <group>
      <mesh position={[0, 0.73, 0]} material={m.table} castShadow receiveShadow>
        <boxGeometry args={[length, 0.04, width]} />
      </mesh>
      {[-length / 4, length / 4].map((x) => (
        <mesh key={x} position={[x, 0.36, 0]} material={m.deskLeg} castShadow>
          <boxGeometry args={[0.08, 0.72, Math.max(width - 0.4, 0.2)]} />
        </mesh>
      ))}
      {chairs.map(([x, y, z, r], i) => (
        <Chair key={i} position={[x, y, z]} rotation={r} />
      ))}
    </group>
  )
}

export function Rack({ units, base }: { units: number; base: number }) {
  const m = useMaterials()
  const height = units * RACK_U + 0.04
  const depth = base > RACK_BASE ? 0.45 : 1.0
  const top = base + height
  const posts: [number, number][] = [
    [-0.28, -depth / 2 + 0.02],
    [0.28, -depth / 2 + 0.02],
    [-0.28, depth / 2 - 0.02],
    [0.28, depth / 2 - 0.02],
  ]
  return (
    <group>
      {base > RACK_BASE ? (
        <mesh position={[0, base / 2, -depth / 2 + 0.05]} material={m.rack} castShadow>
          <boxGeometry args={[0.1, base, 0.1]} />
        </mesh>
      ) : (
        <mesh position={[0, 0.03, 0]} material={m.rack} castShadow receiveShadow>
          <boxGeometry args={[0.6, 0.06, depth]} />
        </mesh>
      )}
      {posts.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, base + height / 2, z]} material={m.rack} castShadow>
          <boxGeometry args={[0.035, height, 0.035]} />
        </mesh>
      ))}
      {/* Tinted glass back and sides keep rack contents visible from any camera angle. */}
      <mesh position={[0, base + height / 2, -depth / 2 + 0.01]} material={m.rackGlass}>
        <boxGeometry args={[0.6, height, 0.02]} />
      </mesh>
      {[-0.29, 0.29].map((x) => (
        <mesh key={x} position={[x, base + height / 2, 0]} material={m.rackGlass}>
          <boxGeometry args={[0.01, height, depth - 0.04]} />
        </mesh>
      ))}
      {[-depth / 2 + 0.02, depth / 2 - 0.02].map((z) => (
        <mesh key={z} position={[0, top, z]} material={m.rack}>
          <boxGeometry args={[0.6, 0.03, 0.035]} />
        </mesh>
      ))}
      {base > RACK_BASE && (
        <mesh position={[0, base - 0.015, 0]} material={m.rack}>
          <boxGeometry args={[0.6, 0.03, depth]} />
        </mesh>
      )}
    </group>
  )
}

export function Shelf() {
  const m = useMaterials()
  return (
    <group>
      {[-0.585, 0.585].map((x) => (
        <mesh key={x} position={[x, 0.8, 0]} material={m.shelf} castShadow>
          <boxGeometry args={[0.03, 1.6, 0.42]} />
        </mesh>
      ))}
      {SHELF_LEVELS.map((y) => (
        <mesh key={y} position={[0, y, 0]} material={m.shelf} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.025, 0.45]} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Devices                                                              */
/* ------------------------------------------------------------------ */

export interface DeviceModelProps {
  category: DeviceCategory
  status: DeviceStatus
  spare: boolean
  context: 'rack' | 'shelf' | 'free'
  state: VisualState
}

function useStateMaterials(state: VisualState, status: DeviceStatus, spare: boolean) {
  const m = useMaterials()
  const pick = (base: Material) =>
    state === 'selected' ? m.selected : state === 'hover' ? m.hover : state === 'ghost' ? m.ghost : base
  const led = state === 'ghost' ? m.ghost : m.status[spare ? 'unknown' : status]
  return { m, pick, led }
}

function RackUnitModel({ category, status, spare, state }: DeviceModelProps) {
  const { m, pick, led } = useStateMaterials(state, status, spare)
  const units = RACK_UNITS[category] ?? 1
  const h = units * RACK_U - 0.01
  const face = category === 'storage' || category === 'server' ? m.chassisLight : m.chassis
  return (
    <group position={[0, h / 2 + 0.005, 0]}>
      <mesh material={pick(m.chassis)} castShadow>
        <boxGeometry args={[0.52, h, 0.78]} />
      </mesh>
      <mesh position={[0, 0, 0.395]} material={pick(face)}>
        <boxGeometry args={[0.52, h - 0.008, 0.012]} />
      </mesh>
      {(category === 'switch' || category === 'router' || category === 'firewall') && (
        <mesh position={[-0.04, 0, 0.403]} material={pick(m.chassisLight)}>
          <boxGeometry args={[0.36, h * 0.45, 0.006]} />
        </mesh>
      )}
      <mesh position={[0.22, 0, 0.404]} material={led}>
        <boxGeometry args={[0.035, Math.min(0.02, h * 0.4), 0.006]} />
      </mesh>
    </group>
  )
}

const SPARE_BOX: Partial<Record<DeviceCategory, [number, number, number]>> = {
  laptop: [0.36, 0.06, 0.28],
  monitor: [0.42, 0.34, 0.14],
  desktop: [0.2, 0.38, 0.36],
  switch: [0.44, 0.06, 0.3],
}

function SpareModel({ category, status, spare, state }: DeviceModelProps) {
  const { m, pick, led } = useStateMaterials(state, status, spare)
  const [w, h, d] = SPARE_BOX[category] ?? [0.3, 0.2, 0.25]
  return (
    <group>
      <mesh position={[0, h / 2, 0]} material={pick(m.chassisLight)} castShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      <mesh position={[w / 2 - 0.03, h - 0.01, d / 2 + 0.002]} material={led}>
        <boxGeometry args={[0.03, 0.015, 0.004]} />
      </mesh>
    </group>
  )
}

function MonitorModel({ status, spare, state }: DeviceModelProps) {
  const { m, pick, led } = useStateMaterials(state, status, spare)
  return (
    <group>
      <mesh position={[0, 0.008, 0.02]} material={pick(m.chassis)}>
        <boxGeometry args={[0.2, 0.016, 0.16]} />
      </mesh>
      <mesh position={[0, 0.09, -0.02]} material={pick(m.chassis)}>
        <boxGeometry args={[0.04, 0.15, 0.03]} />
      </mesh>
      <mesh position={[0, 0.32, 0]} material={pick(m.chassis)} castShadow>
        <boxGeometry args={[0.56, 0.34, 0.025]} />
      </mesh>
      <mesh position={[0, 0.325, 0.0135]} material={state === 'normal' ? m.screen : pick(m.screen)}>
        <boxGeometry args={[0.535, 0.31, 0.003]} />
      </mesh>
      <mesh position={[0.24, 0.16, 0.014]} material={led}>
        <boxGeometry args={[0.02, 0.008, 0.003]} />
      </mesh>
    </group>
  )
}

function TowerModel({ status, spare, state }: DeviceModelProps) {
  const { m, pick, led } = useStateMaterials(state, status, spare)
  return (
    <group>
      <mesh position={[0, 0.18, 0]} material={pick(m.chassis)} castShadow>
        <boxGeometry args={[0.17, 0.36, 0.34]} />
      </mesh>
      <mesh position={[0, 0.27, 0.172]} material={led}>
        <boxGeometry args={[0.01, 0.12, 0.004]} />
      </mesh>
    </group>
  )
}

function LaptopModel({ status, spare, state }: DeviceModelProps) {
  const { m, pick, led } = useStateMaterials(state, status, spare)
  return (
    <group>
      <mesh position={[0, 0.009, 0]} material={pick(m.chassisLight)} castShadow>
        <boxGeometry args={[0.32, 0.018, 0.22]} />
      </mesh>
      <group position={[0, 0.018, -0.11]} rotation-x={-0.28}>
        <mesh position={[0, 0.105, 0]} material={pick(m.chassisLight)} castShadow>
          <boxGeometry args={[0.32, 0.21, 0.01]} />
        </mesh>
        <mesh position={[0, 0.105, 0.0055]} material={state === 'normal' ? m.screen : pick(m.screen)}>
          <boxGeometry args={[0.3, 0.19, 0.002]} />
        </mesh>
      </group>
      <mesh position={[0.13, 0.019, 0.09]} material={led}>
        <boxGeometry args={[0.02, 0.003, 0.01]} />
      </mesh>
    </group>
  )
}

function PrinterModel({ status, spare, state }: DeviceModelProps) {
  const { m, pick, led } = useStateMaterials(state, status, spare)
  return (
    <group>
      <mesh position={[0, 0.3, 0]} material={pick(m.chassisLight)} castShadow receiveShadow>
        <boxGeometry args={[0.6, 0.6, 0.58]} />
      </mesh>
      <mesh position={[0, 0.78, -0.02]} material={pick(m.chassisLight)} castShadow>
        <boxGeometry args={[0.58, 0.36, 0.54]} />
      </mesh>
      <mesh position={[0, 0.99, -0.02]} material={pick(m.chassis)} castShadow>
        <boxGeometry args={[0.58, 0.06, 0.52]} />
      </mesh>
      <mesh position={[0.18, 0.97, 0.28]} rotation-x={-0.5} material={pick(m.chassis)}>
        <boxGeometry args={[0.2, 0.012, 0.12]} />
      </mesh>
      <mesh position={[0.18, 0.985, 0.3]} rotation-x={-0.5} material={led}>
        <boxGeometry args={[0.03, 0.004, 0.02]} />
      </mesh>
      <mesh position={[0, 0.62, 0.3]} material={pick(m.chassis)}>
        <boxGeometry args={[0.4, 0.03, 0.04]} />
      </mesh>
    </group>
  )
}

function AccessPointModel({ status, spare, state }: DeviceModelProps) {
  const { m, pick, led } = useStateMaterials(state, status, spare)
  return (
    <group>
      <mesh material={pick(m.ap)} castShadow>
        <cylinderGeometry args={[0.13, 0.14, 0.04, 28]} />
      </mesh>
      <mesh position={[0, 0.021, 0]} material={led}>
        <torusGeometry args={[0.07, 0.006, 6, 28]} />
      </mesh>
    </group>
  )
}

function DisplayModel({ status, spare, state }: DeviceModelProps) {
  const { m, pick, led } = useStateMaterials(state, status, spare)
  return (
    <group>
      <mesh position={[0, 0.015, 0]} material={pick(m.deskLeg)}>
        <boxGeometry args={[0.9, 0.03, 0.5]} />
      </mesh>
      <mesh position={[0, 0.6, -0.05]} material={pick(m.deskLeg)}>
        <boxGeometry args={[0.08, 1.2, 0.05]} />
      </mesh>
      <mesh position={[0, 1.25, 0]} material={pick(m.chassis)} castShadow>
        <boxGeometry args={[1.25, 0.72, 0.05]} />
      </mesh>
      <mesh position={[0, 1.255, 0.026]} material={state === 'normal' ? m.screen : pick(m.screen)}>
        <boxGeometry args={[1.21, 0.68, 0.003]} />
      </mesh>
      <mesh position={[0.56, 0.9, 0.026]} material={led}>
        <boxGeometry args={[0.03, 0.01, 0.003]} />
      </mesh>
    </group>
  )
}

function ConferenceBarModel({ status, spare, state }: DeviceModelProps) {
  const { m, pick, led } = useStateMaterials(state, status, spare)
  return (
    <group position={[0, 0.8, 0.05]}>
      <mesh material={pick(m.chassis)} castShadow>
        <boxGeometry args={[0.9, 0.09, 0.1]} />
      </mesh>
      <mesh position={[0, 0, 0.051]} material={pick(m.chassisLight)}>
        <cylinderGeometry args={[0.03, 0.03, 0.004, 16]} />
      </mesh>
      <mesh position={[0.38, 0, 0.051]} material={led}>
        <boxGeometry args={[0.02, 0.01, 0.003]} />
      </mesh>
    </group>
  )
}

export function DeviceModel(props: DeviceModelProps) {
  if (props.context === 'rack') return <RackUnitModel {...props} />
  if (props.context === 'shelf') return <SpareModel {...props} />
  switch (props.category) {
    case 'monitor':
      return <MonitorModel {...props} />
    case 'desktop':
      return <TowerModel {...props} />
    case 'laptop':
      return <LaptopModel {...props} />
    case 'printer':
      return <PrinterModel {...props} />
    case 'access-point':
      return <AccessPointModel {...props} />
    case 'display':
      return <DisplayModel {...props} />
    case 'conference':
      return <ConferenceBarModel {...props} />
    default:
      return <RackUnitModel {...props} />
  }
}
