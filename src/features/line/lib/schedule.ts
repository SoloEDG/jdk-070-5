import {PHYSICS} from '../model/supports'
import type {TripRun} from './runTrip'

export interface TimeWindow {
  start: number
  end: number
}

/**
 * 托盘对共塔（仓库塔）的占用时窗：索位 s 处于塔区（s < pylonZone）的时间段。
 * 回滑的一趟会产生两个时窗（出站 + 回港）。
 */
export function pylonWindows(run: TripRun): TimeWindow[] {
  const zone = PHYSICS.pylonZone
  const windows: TimeWindow[] = []
  let inside = false
  let start = 0
  for (const e of run.trace) {
    const isIn = e.s < zone
    if (isIn && !inside) {
      start = e.t
      inside = true
    } else if (!isIn && inside) {
      windows.push({start, end: e.t})
      inside = false
    }
  }
  if (inside) windows.push({start, end: run.duration})
  return windows
}

export interface ConflictEvent {
  start: number
  end: number
}

/**
 * 同一安装图下的两趟预演：second 比 first 晚 spacing 秒发车。
 * 两条滑索只在共塔处三维接触，因此仅当两托盘在同一时刻都扫过塔区才冲突；
 * 平面图上的交叉不构成冲突（时窗不重叠即安全）。
 */
export function scheduleConflict(first: TripRun, second: TripRun, spacing: number): ConflictEvent | null {
  const wf = pylonWindows(first)
  const ws = pylonWindows(second)
  for (const a of wf) {
    for (const b of ws) {
      const lo = Math.max(a.start, b.start + spacing)
      const hi = Math.min(a.end, b.end + spacing)
      if (lo < hi) return {start: lo, end: hi}
    }
  }
  return null
}

export interface ScheduleResult {
  order: [string, string]
  spacing: number
  conflict: ConflictEvent | null
  delivered: string[]
  returned: string[]
}

/** 按指定发车顺序组装一趟调度结果，投递结果只看真实落点。 */
export function planSchedule(runs: TripRun[], order: [string, string], spacing: number): ScheduleResult {
  const byId = new Map(runs.map((r) => [r.target, r]))
  const first = byId.get(order[0])!
  const second = byId.get(order[1])!
  const conflict = scheduleConflict(first, second, spacing)
  const delivered = runs.filter((r) => r.outcome === 'delivered').map((r) => r.target)
  const returned = runs.filter((r) => r.outcome === 'returned').map((r) => r.target)
  return {order, spacing, conflict, delivered, returned}
}
