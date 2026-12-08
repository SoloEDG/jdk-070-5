import {useEffect, useMemo, useRef, useState} from 'react'
import {buildRehearsal} from '../lib/rehearsal'
import {planSchedule} from '../lib/schedule'
import {PHYSICS} from '../model/supports'
import {LineMap} from './LineMap'
import {SchedulePanel, type OrderMode} from './SchedulePanel'
import {TripCard} from './TripCard'

export function RehearsalView() {
  const rehearsal = useMemo(buildRehearsal, [])
  const [mode, setMode] = useState<OrderMode>('direct')
  const [spacing, setSpacing] = useState(PHYSICS.safeSpacing)
  const [clock, setClock] = useState(0)
  const [playing, setPlaying] = useState(false)
  const timer = useRef<number | null>(null)

  const order: [string, string] = mode === 'direct' ? ['A', 'C'] : ['C', 'A']
  const result = planSchedule(rehearsal.runs, order, spacing)
  const horizon = Math.max(...rehearsal.runs.map((r) => r.duration)) + spacing

  useEffect(() => () => {
    if (timer.current) window.clearInterval(timer.current)
  }, [])

  const tick = () => {
    setClock((c) => {
      const next = c + 0.05
      if (next >= horizon) {
        setPlaying(false)
        return horizon
      }
      return next
    })
  }
  const play = () => {
    if (playing) {
      setPlaying(false)
      if (timer.current) window.clearInterval(timer.current)
      return
    }
    if (clock >= horizon - 1e-6) setClock(0)
    setPlaying(true)
    timer.current = window.setInterval(tick, 50)
  }
  const stop = () => {
    setPlaying(false)
    if (timer.current) window.clearInterval(timer.current)
  }
  const reset = () => {
    stop()
    setClock(0)
  }
  const conflictAt = result.conflict ? result.conflict.start : null

  return (
    <div className="rehearsal">
      <div className="rehearsalTop">
        <LineMap
          runs={rehearsal.runs}
          supports={rehearsal.supports}
          clock={clock}
          spacing={spacing}
          order={order}
          conflictAt={conflictAt}
        />
        <div className="playback">
          <div className="playButtons">
            <button onClick={play}>{playing ? '暂停预演' : '播放预演'}</button>
            <button onClick={reset}>回到发车</button>
          </div>
          <label>
            <span>时刻 {clock.toFixed(2)}s / {horizon.toFixed(2)}s</span>
            <input
              aria-label="预演时刻"
              type="range"
              min={0}
              max={horizon}
              step={0.01}
              value={clock}
              onChange={(e) => {
                stop()
                setClock(+e.target.value)
              }}
            />
          </label>
          <SchedulePanel
            rehearsal={rehearsal}
            mode={mode}
            spacing={spacing}
            onMode={(m) => {
              setMode(m)
              reset()
            }}
            onSpacing={(s) => {
              setSpacing(s)
              reset()
            }}
          />
        </div>
      </div>
      <div className="tripRow">
        {rehearsal.runs.map((run) => (
          <TripCard key={run.target} run={run} supportName={rehearsal.supports[run.target].name} />
        ))}
      </div>
    </div>
  )
}
