import {WEIGHT_LIMIT} from '../model/supports'
import type {TripRun} from '../lib/runTrip'

export function TripCard({run, supportName}: {run: TripRun; supportName: string}) {
  const over = run.loadKg > WEIGHT_LIMIT
  return (
    <article className="tripCard" data-outcome={run.outcome}>
      <header>
        <h3>
          仓库 D → {run.target} · {supportName}
        </h3>
        <span className={over ? 'weightBadge over' : 'weightBadge'}>
          {run.loadKg}kg / 限 {WEIGHT_LIMIT}kg {over ? '· 超重' : '· 合规'}
        </span>
      </header>
      <ul className="tripStats">
        <li>
          索长 <b>{run.cable.length.toFixed(2)}</b> · 压弯垂度 <b>{run.cable.sag.toFixed(2)}</b>
        </li>
        <li>
          最陡区在索位 s=<b>{run.steepest.s.toFixed(2)}</b>（坡度 {run.steepest.slope.toFixed(2)}），托盘经过时延续速度{' '}
          <b>{run.steepest.speed.toFixed(2)}</b>，全程峰值 <b>{run.maxSpeed.toFixed(2)}</b>
        </li>
        <li>
          全程耗时 <b>{run.duration.toFixed(2)}s</b> · 真实落点：
          <b className={run.outcome === 'delivered' ? 'ok' : 'warn'}>
            {run.outcome === 'delivered' ? `邮亭 ${run.target}（已投递）` : `回滑停靠仓库 D（未投递）`}
          </b>
        </li>
      </ul>
      {run.firstScrape ? (
        <p className="scrape">
          首个刮擦点：t=<b>{run.firstScrape.t.toFixed(2)}s</b>，索位 s=<b>{run.firstScrape.s.toFixed(2)}</b>
          ，触及 {run.firstScrape.bandColumn.toFixed(1)} 区倾斜带面（带宽坐标 {run.firstScrape.cross.toFixed(2)}），
          当时速度 {run.firstScrape.speed.toFixed(2)}，净空仅 {run.firstScrape.clearance.toFixed(3)}
        </p>
      ) : (
        <p className="scrape clean">全程未刮擦带面</p>
      )}
    </article>
  )
}
