/**
 * Floor layouts: geometry reconstructed from the architectural drawing.
 *
 * Room polygons are authored in plan-pixel coordinates (so they can be checked
 * directly against the source sheet) and walls are extracted from the raster
 * by `scripts/extract_walls.py`. Both are converted to metres here, using the
 * calibration stored alongside the plan.
 */
import type { Vec2 } from '../../domain/types'
import {
  type Bounds,
  polygonArea,
  polygonBounds,
  polygonCentroid,
  mostInteriorPoint,
} from '../../lib/geometry'
import plan3 from './plan-3e-verdieping.json'
import plan3Walls from './plan-3e-verdieping.walls.json'

export interface RoomShape {
  id: string
  unit: string
  planLabel: string
  planArea?: number
  polygon: Vec2[]
  bounds: Bounds
  centroid: Vec2
  /** Interior point with the most clearance; used for labels and ceiling devices. */
  anchor: Vec2
  /** Computed floor area in m² (wall centre-lines, so slightly above the drawing's VBR). */
  area: number
}

/** Axis-aligned wall block: centre and footprint in metres. */
export interface WallBlock {
  cx: number
  cz: number
  w: number
  d: number
}

export interface FloorLayout {
  id: string
  source: {
    url: string
    sheet: string
    title: string
    author: string
  }
  pxPerMeter: number
  outline: Vec2[]
  balconies: Vec2[][]
  rooms: Record<string, RoomShape>
  roomOrder: string[]
  walls: WallBlock[]
  bounds: Bounds
  /** Placement of the original drawing as a ground overlay. */
  planImage: { center: Vec2; width: number; depth: number }
}

interface PlanSource {
  id: string
  source: { file: string; sheet: string; title: string; author: string; imageSize: number[] }
  calibration: { pxPerMeter: number; originPx: number[] }
  outline: number[][]
  balconies: number[][][]
  rooms: { id: string; unit: string; planLabel: string; planArea?: number; polygon: number[][] }[]
}

interface WallSource {
  rects: number[][]
}

function buildLayout(plan: PlanSource, wallSource: WallSource): FloorLayout {
  const s = plan.calibration.pxPerMeter
  const [ox, oy] = plan.calibration.originPx
  const toWorld = (p: number[]): Vec2 => [(p[0] - ox) / s, (p[1] - oy) / s]
  const round = (v: number) => Math.round(v * 1000) / 1000

  const rooms: Record<string, RoomShape> = {}
  for (const r of plan.rooms) {
    const polygon = r.polygon.map(toWorld)
    rooms[r.id] = {
      id: r.id,
      unit: r.unit,
      planLabel: r.planLabel,
      planArea: r.planArea,
      polygon,
      bounds: polygonBounds(polygon),
      centroid: polygonCentroid(polygon),
      anchor: mostInteriorPoint(polygon),
      area: Math.round(polygonArea(polygon) * 10) / 10,
    }
  }

  const walls = wallSource.rects.map(([x, y, w, h]) => ({
    cx: round((x + w / 2 - ox) / s),
    cz: round((y + h / 2 - oy) / s),
    w: round(w / s),
    d: round(h / s),
  }))

  const outline = plan.outline.map(toWorld)
  const [iw, ih] = plan.source.imageSize
  return {
    id: plan.id,
    source: {
      url: `${import.meta.env.BASE_URL}${plan.source.file}`,
      sheet: plan.source.sheet,
      title: plan.source.title,
      author: plan.source.author,
    },
    pxPerMeter: s,
    outline,
    balconies: plan.balconies.map((b) => b.map(toWorld)),
    rooms,
    roomOrder: plan.rooms.map((r) => r.id),
    walls,
    bounds: polygonBounds(outline),
    planImage: { center: toWorld([iw / 2, ih / 2]), width: iw / s, depth: ih / s },
  }
}

const LAYOUTS: Record<string, FloorLayout> = {
  [plan3.id]: buildLayout(plan3 as PlanSource, plan3Walls as WallSource),
}

export function getLayout(id: string): FloorLayout {
  const layout = LAYOUTS[id]
  if (!layout) throw new Error(`Unknown floor layout: ${id}`)
  return layout
}
