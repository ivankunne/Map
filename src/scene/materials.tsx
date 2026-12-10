/* eslint-disable react-refresh/only-export-components -- context module: provider + hook belong together */
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import type { DeviceStatus } from '../domain/types'
import type { ScenePalette } from './palette'

/** Shared materials for furniture and equipment; rebuilt only when the palette changes. */
export interface SceneMaterials {
  desk: THREE.Material
  deskLeg: THREE.Material
  chair: THREE.Material
  chassis: THREE.Material
  chassisLight: THREE.Material
  screen: THREE.Material
  rack: THREE.Material
  rackGlass: THREE.Material
  table: THREE.Material
  shelf: THREE.Material
  ap: THREE.Material
  hover: THREE.Material
  selected: THREE.Material
  ghost: THREE.Material
  accent: THREE.Material
  status: Record<DeviceStatus, THREE.Material>
}

const MaterialsContext = createContext<SceneMaterials | null>(null)

function build(p: ScenePalette): SceneMaterials {
  const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, ...extra })
  const glow = (color: string) => new THREE.MeshBasicMaterial({ color, toneMapped: false })
  return {
    desk: std(p.desk, { roughness: 0.85 }),
    deskLeg: std(p.deskLeg, { metalness: 0.3, roughness: 0.5 }),
    chair: std(p.chair, { roughness: 0.9 }),
    chassis: std(p.chassis, { roughness: 0.45, metalness: 0.25 }),
    chassisLight: std(p.chassisLight, { roughness: 0.55 }),
    screen: std(p.screen, { roughness: 0.25, metalness: 0.1, emissive: new THREE.Color(p.accent), emissiveIntensity: 0.08 }),
    rack: std(p.rack, { roughness: 0.5, metalness: 0.35 }),
    rackGlass: std(p.rackGlass, { transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.1 }),
    table: std(p.table, { roughness: 0.8 }),
    shelf: std(p.shelf, { roughness: 0.6, metalness: 0.2 }),
    ap: std(p.ap, { roughness: 0.4 }),
    hover: std(p.accent, { emissive: new THREE.Color(p.accent), emissiveIntensity: 0.25, roughness: 0.5 }),
    selected: std(p.accent, { emissive: new THREE.Color(p.accent), emissiveIntensity: 0.55, roughness: 0.4 }),
    ghost: std(p.ghost, { transparent: true, opacity: 0.22, depthWrite: false }),
    accent: glow(p.accent),
    status: {
      online: glow(p.status.online),
      warning: glow(p.status.warning),
      offline: glow(p.status.offline),
      unknown: glow(p.status.unknown),
    },
  }
}

export function MaterialsProvider({ palette, children }: { palette: ScenePalette; children: ReactNode }) {
  const materials = useMemo(() => build(palette), [palette])
  useEffect(
    () => () => {
      const { status, ...rest } = materials
      Object.values(rest).forEach((m) => m.dispose())
      Object.values(status).forEach((m) => m.dispose())
    },
    [materials],
  )
  return <MaterialsContext.Provider value={materials}>{children}</MaterialsContext.Provider>
}

export function useMaterials(): SceneMaterials {
  const value = useContext(MaterialsContext)
  if (!value) throw new Error('useMaterials must be used inside MaterialsProvider')
  return value
}
