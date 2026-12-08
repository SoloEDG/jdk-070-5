import {PHYSICS} from '../model/supports'
import {planSchedule} from '../lib/schedule'
import type {Rehearsal} from '../lib/rehearsal'

export type OrderMode = 'direct' | 'swapped'

export function SchedulePanel({
  rehearsal,
  mode,
  spacing,
  onMode,
  onSpacing,
}: {
  rehearsal: Rehearsal
  mode: OrderMode
  spacing: number
  onMode: (m: OrderMode) => void
  onSpacing: (s: number) => void
}) {
  const order: [string, string] = mode === 'direct' ? ['A', 'C'] : ['C', 'A']
  const result = planSchedule(rehearsal.runs, order, spacing)
  return (
    <section className="schedule">
      <h2>两趟发车调度（同一安装图）</h2>
      <div className="modeRow" role="group" aria-label="发车顺序">
        <button className={mode === 'direct' ? 'active' : ''} onClick={() => onMode('direct')}>
          顺序 A → C
        </button>
        <button className={mode === 'swapped' ? 'active' : ''} onClick={() => onMode('swapped')}>
          交换顺序 C → A
        </button>
      </div>
      <label className="spacingSlide">
        <span>
          发车间隔 <b>{spacing.toFixed(2)}s</b>
        </span>
        <input
          aria-label="发车间隔"
          type="range"
          min={0}
          max={PHYSICS.safeSpacing}
          step={0.05}
          value={spacing}
          onChange={(e) => onSpacing(+e.target.value)}
        />
        <button onClick={() => onSpacing(0)}>同时发车</button>
      </label>
      <p className="spacing">
        当前顺序 <b>{result.order.join(' → ')}</b>（安装图不变，仅交换两趟发车次序）
      </p>
      <div className={`conflict ${result.conflict ? 'hit' : 'clear'}`} role="status">
        {result.conflict
          ? `冲突：两托盘在 t=${result.conflict.start.toFixed(2)}–${result.conflict.end.toFixed(2)}s 同时扫过共塔 D`
          : '无冲突：两索仅在共塔接触，托盘占用时窗不重叠'}
      </div>
      <p className="gapNote">
        两索离开塔区后最小三维间距 <b>{rehearsal.cableGapOffPylon.toFixed(2)}</b>
        ，平面图上的交叉在真实空间并不接触；是否冲突只取决于托盘是否同一时刻扫过重合处。
      </p>
      <div className="dockCheck">
        <h3>托盘停靠核对（实际未投递）</h3>
        <ul>
          {rehearsal.runs.map((r) => (
            <li key={r.target} data-undelivered={r.outcome !== 'delivered'}>
              {r.target} 趟：
              {r.outcome === 'delivered' ? (
                <span className="ok">邮亭 {r.target} 签收，邮件已按真实落点投递</span>
              ) : (
                <span className="warn">未越过压弯中段，回滑停靠仓库 D —— 邮件仍在托盘内，实际未投递</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
