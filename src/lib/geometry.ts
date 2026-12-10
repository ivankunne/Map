import type { Vec2 } from '../domain/types'

export interface Bounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export function polygonArea(points: Vec2[]): number {
  let sum = 0
  for (let i = 0; i < points.length; i++) {
    const [x1, z1] = points[i]
    const [x2, z2] = points[(i + 1) % points.length]
    sum += x1 * z2 - x2 * z1
  }
  return Math.abs(sum) / 2
}

export function polygonCentroid(points: Vec2[]): Vec2 {
  let a = 0
  let cx = 0
  let cz = 0
  for (let i = 0; i < points.length; i++) {
    const [x1, z1] = points[i]
    const [x2, z2] = points[(i + 1) % points.length]
    const cross = x1 * z2 - x2 * z1
    a += cross
    cx += (x1 + x2) * cross
    cz += (z1 + z2) * cross
  }
  if (Math.abs(a) < 1e-9) return points[0]
  return [cx / (3 * a), cz / (3 * a)]
}

export function polygonBounds(points: Vec2[]): Bounds {
  const b: Bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity }
  for (const [x, z] of points) {
    b.minX = Math.min(b.minX, x)
    b.maxX = Math.max(b.maxX, x)
    b.minZ = Math.min(b.minZ, z)
    b.maxZ = Math.max(b.maxZ, z)
  }
  return b
}

export function pointInPolygon([x, z]: Vec2, points: Vec2[]): boolean {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, zi] = points[i]
    const [xj, zj] = points[j]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside
  }
  return inside
}

function distanceToSegment([px, pz]: Vec2, [ax, az]: Vec2, [bx, bz]: Vec2): number {
  const dx = bx - ax
  const dz = bz - az
  const len2 = dx * dx + dz * dz
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2))
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
}

/** Distance from an interior point to the nearest polygon edge (0 if outside). */
export function clearance(point: Vec2, points: Vec2[]): number {
  if (!pointInPolygon(point, points)) return 0
  let min = Infinity
  for (let i = 0; i < points.length; i++) {
    min = Math.min(min, distanceToSegment(point, points[i], points[(i + 1) % points.length]))
  }
  return min
}

/** Approximate "pole of inaccessibility": the interior point farthest from all edges. */
export function mostInteriorPoint(points: Vec2[], step = 0.25): Vec2 {
  const b = polygonBounds(points)
  let best: Vec2 = polygonCentroid(points)
  let bestClearance = clearance(best, points)
  for (let x = b.minX + step / 2; x < b.maxX; x += step) {
    for (let z = b.minZ + step / 2; z < b.maxZ; z += step) {
      const c = clearance([x, z], points)
      if (c > bestClearance + 1e-6) {
        bestClearance = c
        best = [x, z]
      }
    }
  }
  return best
}

/** Distance from a point to a polygon: 0 inside, otherwise distance to the nearest edge. */
export function distanceToPolygon(point: Vec2, points: Vec2[]): number {
  if (pointInPolygon(point, points)) return 0
  let min = Infinity
  for (let i = 0; i < points.length; i++) {
    min = Math.min(min, distanceToSegment(point, points[i], points[(i + 1) % points.length]))
  }
  return min
}
