import { useTexture } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getLayout, type FloorLayout } from '../data/layout/layouts'
import { repository } from '../data/repository'
import { hasActiveFilters, matchesFilters, roomStatus } from '../domain/insights'
import { usePrefersReducedMotion } from '../lib/theme'
import { useAppStore } from '../store/appStore'
import { BuildingShell } from './BuildingShell'
import { CameraRig } from './CameraRig'
import { EquipmentLayer, type Mounted } from './equipment/EquipmentLayer'
import { MaterialsProvider } from './materials'
import { PickSurface } from './PickSurface'
import { useScenePalette, type ScenePalette } from './palette'
import { RoomFloors, type RoomInfo } from './RoomFloors'
import { LabelProjector } from './LabelProjector'

function Lights({ layout, palette }: { layout: FloorLayout; palette: ScenePalette }) {
  const { minX, maxX, minZ, maxZ } = layout.bounds
  const cx = (minX + maxX) / 2
  const cz = (minZ + maxZ) / 2
  const half = Math.max(maxX - minX, maxZ - minZ) / 2 + 4
  return (
    <>
      <ambientLight intensity={0.85} />
      <hemisphereLight args={[palette.slab, palette.ground, 0.65]} />
      <directionalLight
        position={[cx - 14, 32, cz + 20]}
        intensity={1.9}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-camera-near={1}
        shadow-camera-far={90}
      >
        <object3D attach="target" position={[cx, 0, cz]} />
      </directionalLight>
    </>
  )
}

function PlanOverlay({ layout }: { layout: FloorLayout }) {
  const texture = useTexture(layout.source.url, (loaded) => {
    loaded.colorSpace = THREE.SRGBColorSpace
    loaded.anisotropy = 8
  })
  const { center, width, depth } = layout.planImage
  return (
    <mesh position={[center[0], 0.03, center[1]]} rotation-x={-Math.PI / 2} renderOrder={1}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial map={texture} transparent opacity={0.9} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/** Rooms, equipment and labels for one floor; rises into place when the floor changes. */
function FloorContents({ floorId, layout, palette }: { floorId: string; layout: FloorLayout; palette: ScenePalette }) {
  const filters = useAppStore((s) => s.filters)
  const reduced = usePrefersReducedMotion()
  const invalidate = useThree((s) => s.invalidate)
  const group = useRef<THREE.Group>(null)
  const progress = useRef(reduced ? 1 : 0)

  const data = useMemo(() => {
    const rooms = repository.rooms(floorId)
    const fixtures = repository.fixtures(floorId)
    const devicesByFixture = new Map<string, Mounted[]>()
    for (const device of repository.devicesOnFloor(floorId)) {
      const placement = repository.placement(device.id)
      if (!placement) continue
      const list = devicesByFixture.get(placement.fixtureId) ?? []
      list.push({ device, slot: placement.slot })
      devicesByFixture.set(placement.fixtureId, list)
    }
    return { rooms, fixtures, devicesByFixture }
  }, [floorId])

  const filtersActive = hasActiveFilters(filters)
  const roomInfo = useMemo(() => {
    const info = new Map<string, RoomInfo>()
    for (const room of data.rooms) {
      const devices = repository.devicesInRoom(room.id)
      info.set(room.id, { status: roomStatus(devices), matching: devices.filter((d) => matchesFilters(d, filters)).length })
    }
    return info
  }, [data, filters])

  useFrame((_, delta) => {
    const g = group.current
    if (!g || progress.current >= 1) return
    progress.current = Math.min(1, progress.current + delta / 0.45)
    const t = 1 - Math.pow(1 - progress.current, 3)
    g.position.y = (1 - t) * -0.6
    g.scale.y = 0.4 + 0.6 * t
    invalidate()
  })
  useEffect(() => invalidate(), [invalidate])

  return (
    <group ref={group}>
      <RoomFloors rooms={data.rooms} shapes={layout.rooms} info={roomInfo} palette={palette} filtersActive={filtersActive} />
      <EquipmentLayer fixtures={data.fixtures} devicesByFixture={data.devicesByFixture} />
    </group>
  )
}

/** Keeps the pointer cursor in sync with the hover state. */
function useHoverCursor() {
  useEffect(() => {
    const unsubscribe = useAppStore.subscribe((s, prev) => {
      if (s.hover !== prev.hover) document.body.style.cursor = s.hover ? 'pointer' : ''
    })
    return () => {
      unsubscribe()
      document.body.style.cursor = ''
    }
  }, [])
}

export default function FloorplanCanvas() {
  const floorId = useAppStore((s) => s.floorId)
  const showPlan = useAppStore((s) => s.showPlan)
  const setHover = useAppStore((s) => s.setHover)
  const palette = useScenePalette()
  const layout = getLayout(repository.floor(floorId)!.layoutId)
  useHoverCursor()

  return (
    <Canvas
      shadows="percentage"
      flat
      dpr={[1, 2]}
      frameloop="demand"
      camera={{ fov: 34, near: 0.3, far: 400, position: [-14, 40, 38] }}
      gl={{ antialias: true, preserveDrawingBuffer: false }}
      onPointerMissed={() => setHover(null)}
      onPointerLeave={() => setHover(null)}
      aria-label="Interactive 3D floorplan"
    >
      <color attach="background" args={[palette.bg]} />
      <MaterialsProvider palette={palette}>
        <Lights layout={layout} palette={palette} />
        <CameraRig layout={layout} />
        <LabelProjector />
        <PickSurface floorId={floorId}>
          <BuildingShell layout={layout} palette={palette} />
          <FloorContents key={floorId} floorId={floorId} layout={layout} palette={palette} />
        </PickSurface>
        {showPlan && (
          <Suspense fallback={null}>
            <PlanOverlay layout={layout} />
          </Suspense>
        )}
      </MaterialsProvider>
    </Canvas>
  )
}
