import {PHYSICS} from '../model/supports'
import {buildCable, nearestBand, type BandSample, type Cable, type NearestBand, type Point3, type Support} from './geometry'

export interface TracePoint {
  t: number
  s: number
  v: number
  scraping: boolean
}

export interface ScrapeEvent {
  t: number
  s: number
  bandColumn: number
  cross: number
  speed: number
  clearance: number
}

export type Outcome = 'delivered' | 'returned'

export interface TripRun {
  target: string
  loadKg: number
  cable: Cable
  trace: TracePoint[]
  duration: number
  maxSpeed: number
  /** 最陡区（坡度最大处）的索位、坡度与当时延续下来的速度。 */
  steepest: {s: number; slope: number; speed: number}
  /** 首个刮擦点。 */
  firstScrape: ScrapeEvent | null
  outcome: Outcome
  endS: number
}

/**
 * 预演单趟限重运输。
 * 沿悬索弧向积分：a = g·(-Tz) − μ·v，刮擦时叠加刮擦摩擦。
 * 速度可正可负，托盘失速后会自然回滑；到达邮亭锚点记为投递，退回仓库锚点记为回港。
 */
export function runTrip(
  depot: Support,
  target: Support,
  loadKg: number,
  grid: BandSample[],
): TripRun {
  const cable = buildCable(depot.anchor, target.anchor, loadKg, depot.id, target.id)
  const {gravity, rollFriction, scrapeFriction, trayRadius, launchSpeed, dt} = PHYSICS
  let s = 0
  let v = launchSpeed
  let t = 0
  let maxSpeed = 0
  let firstScrape: ScrapeEvent | null = null
  const steepest = {s: 0, slope: -Infinity, speed: launchSpeed}
  const trace: TracePoint[] = []

  while (t < 60) {
    const tangent = cable.tangent(s)
    const slope = -tangent.z
    if (slope > steepest.slope) {
      steepest.s = s
      steepest.slope = slope
      steepest.speed = v
    }
    const near: NearestBand = nearestBand(grid, cable.point(s))
    const scraping = near.d < trayRadius && s > 0.02 && s < 0.99
    if (scraping && !firstScrape) {
      firstScrape = {
        t,
        s,
        bandColumn: near.column,
        cross: near.cross,
        speed: v,
        clearance: near.d,
      }
    }
    const accel = gravity * slope - rollFriction * v - (scraping ? scrapeFriction * v : 0)
    trace.push({t, s, v, scraping})
    v += accel * dt
    s += (v * dt) / cable.length
    t += dt
    maxSpeed = Math.max(maxSpeed, Math.abs(v))
    if (s >= 1) {
      s = 1
      return finish('delivered', s)
    }
    if (s <= 0) {
      s = 0
      return finish('returned', s)
    }
  }
  return finish('returned', s)

  function finish(outcome: Outcome, endS: number): TripRun {
    return {
      target: target.id,
      loadKg,
      cable,
      trace,
      duration: t,
      maxSpeed,
      steepest,
      firstScrape,
      outcome,
      endS,
    }
  }
}

/** 在给定时刻取托盘索位与三维位置（含回滑后的同一轨迹复用）。 */
export function positionAt(run: TripRun, time: number): {s: number; p: Point3} | null {
  const {trace} = run
  if (time < 0 || time > run.duration || trace.length === 0) return null
  let lo = 0
  let hi = trace.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (trace[mid].t < time) lo = mid + 1
    else hi = mid
  }
  const e = trace[lo]
  return {s: e.s, p: run.cable.point(e.s)}
}
