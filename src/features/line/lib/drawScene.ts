import {
  bandPoint,
  project3,
  type Cable,
  type Point3,
  type Support,
} from './geometry'
import type {TripRun} from './runTrip'

function poly(ctx: CanvasRenderingContext2D, pts: Point3[], angle: number, fill: string, alpha: number) {
  ctx.globalAlpha = alpha
  ctx.beginPath()
  pts.forEach((p, i) => {
    const q = project3(p, angle)
    if (i === 0) ctx.moveTo(q.x, q.y)
    else ctx.lineTo(q.x, q.y)
  })
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.globalAlpha = 1
}

function drawBand(ctx: CanvasRenderingContext2D, angle: number) {
  const mesh = []
  for (let index = 0; index < 144; index++) {
    const column = index / 12
    const next = (index + 1) / 12
    const pts = [
      bandPoint(column, -0.72),
      bandPoint(next, -0.72),
      bandPoint(next, 0.72),
      bandPoint(column, 0.72),
    ]
    const depth = pts.reduce((sum, p) => sum + project3(p, angle).z, 0)
    mesh.push({pts, depth, seam: index < 4 || index >= 140})
  }
  mesh.sort((a, b) => a.depth - b.depth)
  for (const m of mesh) poly(ctx, m.pts, angle, m.seam ? '#8a6bb0' : '#3d6696', 0.28)
}

function drawCable(ctx: CanvasRenderingContext2D, cable: Cable, supports: Record<string, Support>, angle: number, color: string) {
  ctx.strokeStyle = color
  ctx.lineWidth = 1.6
  ctx.setLineDash([5, 4])
  ctx.beginPath()
  for (let i = 0; i <= 120; i++) {
    const q = project3(cable.point(i / 120), angle)
    if (i === 0) ctx.moveTo(q.x, q.y)
    else ctx.lineTo(q.x, q.y)
  }
  ctx.stroke()
  ctx.setLineDash([])
  // 塔柱：带面 → 锚点
  for (const id of [cable.fromId, cable.toId]) {
    const s = supports[id]
    const a = project3(s.band, angle)
    const b = project3(s.anchor, angle)
    ctx.strokeStyle = '#9fb4d8'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
}

function drawSupport(ctx: CanvasRenderingContext2D, s: Support, angle: number, delivered: boolean) {
  const q = project3(s.anchor, angle)
  ctx.fillStyle = s.kiosk ? (delivered ? '#7fe0b0' : '#ffd98a') : '#aaccfa'
  ctx.strokeStyle = '#14233b'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(q.x, q.y, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#14233b'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 10px monospace'
  ctx.fillText(s.kiosk ? (delivered ? '✓' : s.id) : s.id, q.x, q.y)
}

export interface SceneState {
  runs: TripRun[]
  supports: Record<string, Support>
  /** 每趟当前动画时刻（秒）。 */
  clock: number
  /** 第二趟相对第一趟的发车间隔。 */
  spacing: number
  order: [string, string]
  conflictAt: number | null
}

export function drawScene(ctx: CanvasRenderingContext2D, state: SceneState, angle: number) {
  ctx.clearRect(0, 0, 880, 490)
  drawBand(ctx, angle)
  const colors: Record<string, string> = {A: '#ffcf6b', C: '#7fe0f0', B: '#ff9ecf'}
  const deliveredIds = state.runs.filter((r) => r.outcome === 'delivered').map((r) => r.target)

  for (const run of state.runs) {
    drawCable(ctx, run.cable, state.supports, angle, colors[run.target] ?? '#ffffff')
    // 首个刮擦点
    if (run.firstScrape) {
      const q = project3(run.cable.point(run.firstScrape.s), angle)
      ctx.strokeStyle = '#ff6b6b'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(q.x, q.y, 6, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#ff6b6b'
      ctx.font = 'bold 11px monospace'
      ctx.fillText('擦', q.x + 11, q.y - 6)
    }
  }

  // 托盘位置：按发车顺序偏移发车时刻
  const byTarget = new Map(state.runs.map((r) => [r.target, r]))
  const [firstId, secondId] = state.order
  const trays: Array<{p: Point3; target: string; scraping: boolean}> = []
  for (const [idx, id] of [firstId, secondId].entries()) {
    const run = byTarget.get(id)!
    const local = state.clock - idx * state.spacing
    if (local < 0 || local > run.duration) continue
    const e = run.trace.find((k) => k.t >= local) ?? run.trace[run.trace.length - 1]
    trays.push({p: run.cable.point(e.s), target: id, scraping: e.scraping})
  }
  for (const tray of trays) {
    const q = project3(tray.p, angle)
    ctx.fillStyle = tray.scraping ? '#ff5a5a' : '#ffffff'
    ctx.strokeStyle = '#14233b'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(q.x, q.y, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  // 同时刻共塔冲突提示
  if (state.conflictAt !== null && Math.abs(state.clock - state.conflictAt) < 0.05) {
    const q = project3(state.supports.D.anchor, angle)
    ctx.strokeStyle = '#ff3b3b'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(q.x, q.y, 16 + 4 * Math.sin(state.clock * 20), 0, Math.PI * 2)
    ctx.stroke()
  }
  for (const s of Object.values(state.supports)) drawSupport(ctx, s, angle, deliveredIds.includes(s.id))
}
