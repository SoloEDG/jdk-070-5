import {CHOSEN_KIOSKS, PARCEL_LOAD, PHYSICS, WEIGHT_LIMIT} from '../model/supports'
import {
  buildBandGrid,
  buildSupports,
  distance,
  nearestBand,
  type Cable,
  type Support,
} from './geometry'
import {runTrip, type TripRun} from './runTrip'

export interface CableMetrics {
  target: string
  cable: Cable
  minClearance: number
  minClearanceAt: number
  overWeight: boolean
}

export interface Rehearsal {
  supports: Record<string, Support>
  runs: TripRun[]
  cableMetrics: CableMetrics[]
  /** 两条滑索离开共塔区后的最小三维间距（平面图交叉但空间不接触的依据）。 */
  cableGapOffPylon: number
  weightLimit: number
}

function minInteriorClearance(cable: Cable, grid: ReturnType<typeof buildBandGrid>) {
  let min = Infinity
  let at = 0
  for (let i = Math.ceil(PHYSICS.pylonZone * 1000); i < 1000; i++) {
    const s = i / 1000
    const d = nearestBand(grid, cable.point(s)).d
    if (d < min) {
      min = d
      at = s
    }
  }
  return {min, at}
}

function pairGapOffPylon(a: Cable, b: Cable): number {
  const start = Math.ceil(PHYSICS.pylonZone * 200)
  let min = Infinity
  for (let i = start; i <= 200; i++) {
    for (let j = start; j <= 200; j++) {
      min = Math.min(min, distance(a.point(i / 200), b.point(j / 200)))
    }
  }
  return min
}

/** 一次性构建整次安装图的两趟预演（发车顺序可在 UI 交换，安装图不变）。 */
export function buildRehearsal(): Rehearsal {
  const supports = buildSupports()
  const grid = buildBandGrid()
  const depot = supports.D
  const runs: TripRun[] = CHOSEN_KIOSKS.map((k) => runTrip(depot, supports[k], PARCEL_LOAD[k], grid))
  const cableMetrics: CableMetrics[] = runs.map((run) => {
    const {min, at} = minInteriorClearance(run.cable, grid)
    return {
      target: run.target,
      cable: run.cable,
      minClearance: min,
      minClearanceAt: at,
      overWeight: run.loadKg > WEIGHT_LIMIT,
    }
  })
  const cableGapOffPylon = pairGapOffPylon(runs[0].cable, runs[1].cable)
  return {supports, runs, cableMetrics, cableGapOffPylon, weightLimit: WEIGHT_LIMIT}
}
