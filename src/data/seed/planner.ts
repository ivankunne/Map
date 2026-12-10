import type { Vec2 } from '../../domain/types'
import { clearance, pointInPolygon } from '../../lib/geometry'
import type { RoomShape } from '../layout/layouts'

export interface Spot {
  pos: Vec2
  rotation: number
}

interface Edge {
  a: Vec2
  b: Vec2
  length: number
  /** Unit normal pointing into the room. */
  normal: Vec2
  exterior: boolean
}

const dist = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** Rotation that makes a fixture's local +z ("front") face direction (dx, dz). */
export const facing = (dx: number, dz: number) => Math.atan2(dx, dz)

/**
 * Places fixtures inside a room polygon without overlapping each other or the
 * walls. Used only while generating the demo dataset; real placements would
 * come from a facilities system or be drawn by an editor.
 */
export class RoomPlanner {
  private occupied: { pos: Vec2; r: number }[] = []
  private readonly polygon: Vec2[]
  readonly shape: RoomShape
  private readonly outline: Vec2[]

  constructor(shape: RoomShape, outline: Vec2[]) {
    this.shape = shape
    this.outline = outline
    this.polygon = shape.polygon
  }

  isFree(pos: Vec2, r: number, wallClearance = r): boolean {
    if (clearance(pos, this.polygon) < wallClearance) return false
    return this.occupied.every((o) => dist(o.pos, pos) >= o.r + r - 1e-6)
  }

  reserve(pos: Vec2, r: number) {
    this.occupied.push({ pos, r })
  }

  private isExterior(p: Vec2): boolean {
    for (let i = 0; i < this.outline.length; i++) {
      const a = this.outline[i]
      const b = this.outline[(i + 1) % this.outline.length]
      const dx = b[0] - a[0]
      const dz = b[1] - a[1]
      const len2 = dx * dx + dz * dz
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len2))
      if (Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dz)) < 0.3) return true
    }
    return false
  }

  /** Room edges, interior walls first (no windows), longest first. */
  private edges(): Edge[] {
    const edges: Edge[] = []
    const pts = this.polygon
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]
      const b = pts[(i + 1) % pts.length]
      const length = dist(a, b)
      if (length < 0.4) continue
      let normal: Vec2 = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length]
      const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      if (!pointInPolygon([mid[0] + normal[0] * 0.05, mid[1] + normal[1] * 0.05], pts)) {
        normal = [-normal[0], -normal[1]]
      }
      edges.push({ a, b, length, normal, exterior: this.isExterior(mid) })
    }
    return edges.sort((x, y) => Number(x.exterior) - Number(y.exterior) || y.length - x.length)
  }

  /** A row of equally spaced fixtures against one wall, facing into the room. */
  alongWall(count: number, opts: { spacing: number; inset: number; r: number; wallClearance: number }): Spot[] {
    for (let n = count; n >= 1; n--) {
      for (const edge of this.edges()) {
        if (edge.length < n * opts.spacing + 0.2) continue
        const dir: Vec2 = [(edge.b[0] - edge.a[0]) / edge.length, (edge.b[1] - edge.a[1]) / edge.length]
        const start = edge.length / 2 - (n * opts.spacing) / 2 + opts.spacing / 2
        const spots: Spot[] = []
        for (let i = 0; i < n; i++) {
          const t = start + i * opts.spacing
          const pos: Vec2 = [
            edge.a[0] + dir[0] * t + edge.normal[0] * opts.inset,
            edge.a[1] + dir[1] * t + edge.normal[1] * opts.inset,
          ]
          if (!this.isFree(pos, opts.r, opts.wallClearance)) break
          spots.push({ pos, rotation: facing(edge.normal[0], edge.normal[1]) })
        }
        if (spots.length === n) {
          spots.forEach((s) => this.reserve(s.pos, opts.r))
          return spots
        }
      }
    }
    return []
  }

  /** Grid of workstation desks (1.4 × 0.7 m) with chair clearance. */
  deskGrid(max: number): Spot[] {
    const { minX, maxX, minZ, maxZ } = this.shape.bounds
    const w = maxX - minX
    const d = maxZ - minZ
    const vertical = d > w * 1.15
    const along = 1.7
    const across = 1.9
    const sx = vertical ? across : along
    const sz = vertical ? along : across
    const cols = Math.max(1, Math.floor((w - 0.5) / sx))
    const rows = Math.max(1, Math.floor((d - 0.5) / sz))
    const x0 = minX + (w - (cols - 1) * sx) / 2
    const z0 = minZ + (d - (rows - 1) * sz) / 2

    const collect = (wallClearance: number) => {
      const spots: Spot[] = []
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const pos: Vec2 = [x0 + c * sx, z0 + r * sz]
          const rotation = vertical ? (c % 2 === 0 ? Math.PI / 2 : -Math.PI / 2) : r % 2 === 0 ? Math.PI : 0
          if (spots.length < max && this.isFree(pos, 0.84, wallClearance)) spots.push({ pos, rotation })
        }
      }
      return spots
    }

    let spots = collect(0.75)
    if (spots.length === 0 && max > 0) {
      // Small rooms: try a single desk at the most open point.
      const pos = this.shape.anchor
      if (this.isFree(pos, 0.5, 0.5)) {
        const rotation = w >= d ? Math.PI : Math.PI / 2
        spots = [{ pos, rotation }]
      }
    }
    spots.forEach((s) => this.reserve(s.pos, 0.84))
    return spots
  }

  /** Free spot close to a corner (printers, standing equipment). */
  corner(r: number): Spot | null {
    const { minX, maxX, minZ, maxZ } = this.shape.bounds
    let best: Vec2 | null = null
    let bestScore = Infinity
    for (let x = minX + 0.1; x < maxX; x += 0.15) {
      for (let z = minZ + 0.1; z < maxZ; z += 0.15) {
        const p: Vec2 = [x, z]
        if (!this.isFree(p, r, r + 0.05)) continue
        const score = Math.min(...this.polygon.map((v) => dist(v, p)))
        if (score < bestScore) {
          bestScore = score
          best = p
        }
      }
    }
    if (!best) return null
    this.reserve(best, r)
    const [ax, az] = this.shape.anchor
    return { pos: best, rotation: facing(ax - best[0], az - best[1]) }
  }

  /** Meeting table centred in the room, long side along the room's long axis. */
  table(): { spot: Spot; size: Vec2 } | null {
    const { minX, maxX, minZ, maxZ } = this.shape.bounds
    const w = maxX - minX
    const d = maxZ - minZ
    const pos = this.shape.anchor
    const room = clearance(pos, this.polygon)
    if (room < 0.9) return null
    let length = Math.min(Math.max(w, d) - 1.8, 4.2)
    let width = Math.min(Math.min(w, d) - 1.8, 1.3)
    length = Math.max(length, 0.9)
    width = Math.max(Math.min(width, length), 0.8)
    const rotation = w >= d ? 0 : Math.PI / 2
    this.reserve(pos, Math.max(length, width) / 2 + 0.6)
    return { spot: { pos, rotation }, size: [length, width] }
  }

  /** Wall-mounted screen at the end of the table axis, preferring an interior wall. */
  wallFacing(from: Spot): Spot | null {
    const axis: Vec2 = [Math.cos(from.rotation), -Math.sin(from.rotation)]
    const candidates: { pos: Vec2; dir: Vec2; exterior: boolean }[] = []
    for (const sign of [1, -1]) {
      const dir: Vec2 = [axis[0] * sign, axis[1] * sign]
      let t = 0
      while (t < 20 && pointInPolygon([from.pos[0] + dir[0] * t, from.pos[1] + dir[1] * t], this.polygon)) t += 0.05
      const pos: Vec2 = [from.pos[0] + dir[0] * (t - 0.12), from.pos[1] + dir[1] * (t - 0.12)]
      candidates.push({ pos, dir, exterior: this.isExterior([from.pos[0] + dir[0] * t, from.pos[1] + dir[1] * t]) })
    }
    const pick = candidates.find((c) => !c.exterior) ?? candidates[0]
    if (!pick) return null
    return { pos: pick.pos, rotation: facing(-pick.dir[0], -pick.dir[1]) }
  }
}
