import {PHYSICS, SUPPORT_DEFS} from '../model/supports'

export interface Point3 {
  x: number
  y: number
  z: number
}

const COLUMNS = 12
const CROSS_AT_LANE = 0.45
const BAND_HALF_WIDTH = 0.72

export const sub = (a: Point3, b: Point3): Point3 => ({x: a.x - b.x, y: a.y - b.y, z: a.z - b.z})
export const add = (a: Point3, b: Point3): Point3 => ({x: a.x + b.x, y: a.y + b.y, z: a.z + b.z})
export const scale = (a: Point3, k: number): Point3 => ({x: a.x * k, y: a.y * k, z: a.z * k})
export const dot = (a: Point3, b: Point3): number => a.x * b.x + a.y * b.y + a.z * b.z
export const length = (a: Point3): number => Math.hypot(a.x, a.y, a.z)
export const distance = (a: Point3, b: Point3): number => length(sub(a, b))
const unit = (a: Point3): Point3 => scale(a, 1 / length(a))

/**
 * 莫比乌斯带参数化，与 features/band/lib/projection.ts 完全同源：
 * u 为环向角，cross ∈ [-0.72, 0.72] 为带宽方向坐标。
 */
export function bandPoint(column: number, cross: number): Point3 {
  const u = (column * 2 * Math.PI) / COLUMNS
  const radius = 2.12 + cross * Math.cos(u / 2)
  return {x: radius * Math.cos(u), y: radius * Math.sin(u), z: cross * Math.sin(u / 2)}
}

export interface BandSample {
  column: number
  cross: number
  p: Point3
}

/** 带面采样网格（12 区 × 带宽 31 层），用于最近带面/净空查询。 */
export function buildBandGrid(): BandSample[] {
  const grid: BandSample[] = []
  const ringSteps = 168
  const widthSteps = 30
  for (let i = 0; i <= ringSteps; i++) {
    const column = (i / ringSteps) * COLUMNS
    for (let j = 0; j <= widthSteps; j++) {
      const cross = -BAND_HALF_WIDTH + (j / widthSteps) * BAND_HALF_WIDTH * 2
      grid.push({column, cross, p: bandPoint(column, cross)})
    }
  }
  return grid
}

export interface NearestBand {
  d: number
  column: number
  cross: number
}

export function nearestBand(grid: BandSample[], p: Point3): NearestBand {
  let best: BandSample = grid[0]
  let bd = Infinity
  for (const g of grid) {
    const d = distance(p, g.p)
    if (d < bd) {
      bd = d
      best = g
    }
  }
  return {d: bd, column: best.column, cross: best.cross}
}

export interface Support {
  id: string
  name: string
  column: number
  lane: number
  cross: number
  band: Point3
  /** 塔柱抬升后的锚点。 */
  anchor: Point3
  kiosk: boolean
}

export function buildSupports(): Record<string, Support> {
  const out: Record<string, Support> = {}
  for (const def of SUPPORT_DEFS) {
    const cross = def.lane * CROSS_AT_LANE
    const band = bandPoint(def.column, cross)
    out[def.id] = {
      id: def.id,
      name: def.name,
      column: def.column,
      lane: def.lane,
      cross,
      band,
      anchor: add(band, {x: 0, y: 0, z: PHYSICS.mastHeight}),
      kiosk: Boolean(def.kiosk),
    }
  }
  return out
}

export interface Cable {
  fromId: string
  toId: string
  length: number
  /** 跨中总垂度（静垂 + 载荷压弯）。 */
  sag: number
  point: (s: number) => Point3
  tangent: (s: number) => Point3
}

/**
 * 悬索：端点弦 + 抛物线垂度 4·sag·s(1-s)。
 * 载荷越大，压弯越深（LOAD 项），这是“压弯的中段”的来源。
 */
export function buildCable(p0: Point3, p1: Point3, loadKg: number, fromId: string, toId: string): Cable {
  const span = distance(p0, p1)
  const sag = PHYSICS.sagPerMetre * span + PHYSICS.sagPerKilo * loadKg
  const point = (s: number): Point3 =>
    add(add(p0, scale(sub(p1, p0), s)), scale({x: 0, y: 0, z: -1}, sag * 4 * s * (1 - s)))
  const tangent = (s: number): Point3 => {
    const t = sub(point(Math.min(1, s + 1e-4)), point(Math.max(0, s - 1e-4)))
    return unit(t)
  }
  return {fromId, toId, length: span, sag, point, tangent}
}

/** 三维点投影到画布，沿用 projection.ts 的观察角约定。 */
export function project3(p: Point3, angle: number): {x: number; y: number; z: number} {
  const side = p.x * Math.cos(angle) - p.y * Math.sin(angle)
  const depth = p.x * Math.sin(angle) + p.y * Math.cos(angle)
  return {x: 440 + side * 122, y: 247 + depth * 59 - p.z * 125, z: depth + p.z * 0.35}
}
