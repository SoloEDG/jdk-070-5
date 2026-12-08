import {useEffect, useRef, useState} from 'react'
import type {Support} from '../lib/geometry'
import {drawScene} from '../lib/drawScene'
import type {TripRun} from '../lib/runTrip'

export function LineMap({
  runs,
  supports,
  clock,
  spacing,
  order,
  conflictAt,
}: {
  runs: TripRun[]
  supports: Record<string, Support>
  clock: number
  spacing: number
  order: [string, string]
  conflictAt: number | null
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [angle, setAngle] = useState(-28)
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) drawScene(ctx, {runs, supports, clock, spacing, order, conflictAt}, (angle * Math.PI) / 180)
  }, [runs, supports, clock, spacing, order, conflictAt, angle])
  return (
    <section className="lineMap">
      <div className="mapTitle">
        <span>滑索安装图（同图两索）</span>
        <span className="seam">红圈 · 首个刮擦点</span>
      </div>
      <canvas ref={canvasRef} width={880} height={490} role="img" aria-label="莫比乌斯带上方的两条滑索与托盘预演" />
      <label className="viewSlide">
        观察角
        <input aria-label="观察角" type="range" min={-180} max={180} value={angle} onChange={(e) => setAngle(+e.target.value)} />
      </label>
    </section>
  )
}
