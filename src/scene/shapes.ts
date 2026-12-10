import * as THREE from 'three'
import type { Vec2 } from '../domain/types'
import type { WallsMode } from '../store/appStore'

export const WALL_HEIGHT: Record<WallsMode, number> = { full: 2.7, cutaway: 1.15, hidden: 0.04 }

/** Shape in the XZ plane (Shape uses x / -z so a -90° X rotation maps it onto the floor). */
export function toShape(points: Vec2[]): THREE.Shape {
  return new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)))
}
