import { Grid } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { FloorLayout } from '../data/layout/layouts'
import { usePrefersReducedMotion } from '../lib/theme'
import { useAppStore } from '../store/appStore'
import type { ScenePalette } from './palette'
import { toShape, WALL_HEIGHT } from './shapes'

const SLAB_DEPTH = 0.28
const SILL_HEIGHT = 0.85

const stop = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.stopPropagation()

function useWallGeometry(layout: FloorLayout) {
  return useMemo(() => {
    const bodies: THREE.BufferGeometry[] = []
    const caps: THREE.BufferGeometry[] = []
    for (const w of layout.walls) {
      const body = new THREE.BoxGeometry(w.w, 1, w.d)
      body.translate(w.cx, 0.5, w.cz)
      bodies.push(body)
      const cap = new THREE.PlaneGeometry(w.w, w.d)
      cap.rotateX(-Math.PI / 2)
      cap.translate(w.cx, 0, w.cz)
      caps.push(cap)
    }
    const walls = mergeGeometries(bodies)
    const wallCaps = mergeGeometries(caps)
    bodies.forEach((g) => g.dispose())
    caps.forEach((g) => g.dispose())

    // Perimeter glazing: a sill band and a glass band along the outline.
    const sills: THREE.BufferGeometry[] = []
    const panes: THREE.BufferGeometry[] = []
    const pts = layout.outline
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i]
      const [bx, bz] = pts[(i + 1) % pts.length]
      const length = Math.hypot(bx - ax, bz - az)
      const angle = Math.atan2(-(bz - az), bx - ax)
      const sill = new THREE.BoxGeometry(length, 1, 0.16)
      sill.translate(0, 0.5, 0)
      sill.rotateY(angle)
      sill.translate((ax + bx) / 2, 0, (az + bz) / 2)
      sills.push(sill)
      const pane = new THREE.BoxGeometry(length, 1, 0.03)
      pane.translate(0, 0.5, 0)
      pane.rotateY(angle)
      pane.translate((ax + bx) / 2, 0, (az + bz) / 2)
      panes.push(pane)
    }
    const sill = mergeGeometries(sills)
    const glass = mergeGeometries(panes)
    sills.forEach((g) => g.dispose())
    panes.forEach((g) => g.dispose())
    return { walls, wallCaps, sill, glass }
  }, [layout])
}

function Walls({ layout, palette }: { layout: FloorLayout; palette: ScenePalette }) {
  const mode = useAppStore((s) => s.wallsMode)
  const target = WALL_HEIGHT[mode]
  const reduced = usePrefersReducedMotion()
  const invalidate = useThree((s) => s.invalidate)
  const geo = useWallGeometry(layout)
  const height = useRef(target)
  const body = useRef<THREE.Mesh>(null)
  const cap = useRef<THREE.Mesh>(null)
  const sill = useRef<THREE.Mesh>(null)
  const glass = useRef<THREE.Mesh>(null)

  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo])
  useEffect(() => invalidate(), [target, invalidate])

  const apply = (h: number) => {
    if (body.current) body.current.scale.y = h
    if (cap.current) cap.current.position.y = h + 0.003
    const sillH = Math.min(h, SILL_HEIGHT)
    if (sill.current) sill.current.scale.y = sillH
    if (glass.current) {
      glass.current.position.y = sillH
      glass.current.scale.y = Math.max(h - sillH, 0.001)
      glass.current.visible = h > sillH + 0.02
    }
  }

  // Initial pose; afterwards only useFrame touches the transforms (so prop updates never snap them).
  useLayoutEffect(() => {
    apply(height.current)
  }, [])

  useFrame((_, delta) => {
    const h = height.current
    if (Math.abs(h - target) < 0.002) {
      if (h !== target) {
        height.current = target
        apply(target)
      }
      return
    }
    height.current = reduced ? target : THREE.MathUtils.damp(h, target, 9, delta)
    apply(height.current)
    invalidate()
  })

  return (
    <group>
      <mesh
        ref={body}
        geometry={geo.walls}
        castShadow
        receiveShadow
        onPointerOver={stop}
        onPointerMove={stop}
        onClick={stop}
        onDoubleClick={stop}
      >
        <meshStandardMaterial color={palette.wall} roughness={0.92} />
      </mesh>
      <mesh ref={cap} geometry={geo.wallCaps} onPointerOver={stop} onClick={stop}>
        <meshBasicMaterial color={palette.wallCap} />
      </mesh>
      <mesh ref={sill} geometry={geo.sill} receiveShadow>
        <meshStandardMaterial color={palette.wall} roughness={0.92} />
      </mesh>
      <mesh ref={glass} geometry={geo.glass}>
        <meshStandardMaterial color={palette.glass} transparent opacity={0.28} roughness={0.05} depthWrite={false} />
      </mesh>
    </group>
  )
}

export function BuildingShell({ layout, palette }: { layout: FloorLayout; palette: ScenePalette }) {
  const slab = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(toShape(layout.outline), { depth: SLAB_DEPTH, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    g.translate(0, -SLAB_DEPTH, 0)
    return g
  }, [layout])
  const balconies = useMemo(
    () =>
      layout.balconies.map((b) => {
        const g = new THREE.ExtrudeGeometry(toShape(b), { depth: 0.12, bevelEnabled: false })
        g.rotateX(-Math.PI / 2)
        g.translate(0, -0.14, 0)
        return g
      }),
    [layout],
  )
  useEffect(() => () => slab.dispose(), [slab])
  useEffect(() => () => balconies.forEach((g) => g.dispose()), [balconies])

  const { minX, maxX, minZ, maxZ } = layout.bounds
  const cx = (minX + maxX) / 2
  const cz = (minZ + maxZ) / 2

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[cx, -SLAB_DEPTH - 0.002, cz]} receiveShadow>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial color={palette.ground} roughness={1} />
      </mesh>
      <Grid
        position={[cx, -SLAB_DEPTH, cz]}
        args={[220, 220]}
        cellSize={1}
        sectionSize={5}
        cellThickness={0.6}
        sectionThickness={1}
        cellColor={palette.slabEdge}
        sectionColor={palette.slabEdge}
        fadeDistance={90}
        fadeStrength={1.6}
        infiniteGrid={false}
      />
      <mesh geometry={slab} receiveShadow castShadow>
        <meshStandardMaterial color={palette.slab} roughness={0.95} />
      </mesh>
      {balconies.map((g, i) => (
        <mesh key={i} geometry={g} receiveShadow>
          <meshStandardMaterial color={palette.balcony} roughness={0.95} />
        </mesh>
      ))}
      <Walls layout={layout} palette={palette} />
    </group>
  )
}
