import type { Protocol } from '../engine/types'
import { SPEED_OPTIONS, type SimulationController } from '../sim/useSimulation'

interface ControlBarProps {
  sim: SimulationController
  /** Omitted in Compare mode, where both protocols run at once. */
  protocol?: Protocol
  onProtocol?: (p: Protocol) => void
  tick: number
}

const btn =
  'whitespace-nowrap rounded-lg border px-3 py-1.5 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40'
const btnPlain = `${btn} border-slate-300 bg-white text-slate-800 hover:bg-slate-100`
const btnBrand = `${btn} border-violet-700 bg-violet-700 text-white hover:bg-violet-800`

export function ControlBar({ sim, protocol, onProtocol, tick }: ControlBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {protocol && onProtocol && (
      <div role="radiogroup" aria-label="Protocol" className="flex rounded-lg border border-slate-300 bg-white p-0.5">
        {(['GBN', 'SR'] as const).map((p) => (
          <button
            key={p}
            role="radio"
            aria-checked={protocol === p}
            onClick={() => onProtocol(p)}
            className={`whitespace-nowrap rounded-md px-3 py-1 text-base font-semibold ${
              protocol === p ? 'bg-violet-700 text-white' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {p === 'GBN' ? 'Go-Back-N' : 'Selective Repeat'}
          </button>
        ))}
      </div>
      )}

      <div className="flex items-center gap-2">
        <button className={btnBrand} onClick={sim.togglePlay} disabled={sim.finished} title="Space">
          {sim.playing ? '❚❚ Pause' : '\u25B6\uFE0E Play'}
        </button>
        <button className={btnPlain} onClick={sim.step} disabled={sim.finished} title="→ or S">
          Step +1 tick
        </button>
        <button className={btnPlain} onClick={sim.runToEnd} disabled={sim.finished} title="E">
          {'\u23ED\uFE0E Run to end'}
        </button>
        <button className={btnPlain} onClick={sim.reset} title="R">
          ↺ Reset
        </button>
      </div>

      <label className="flex items-center gap-2 whitespace-nowrap text-base text-slate-700">
        Speed
        <select
          className="rounded-md border border-slate-300 bg-white px-2 py-1"
          value={sim.speed}
          onChange={(e) => sim.setSpeed(Number(e.target.value))}
        >
          {SPEED_OPTIONS.map((s) => (
            <option key={s} value={s}>{s} ticks/s</option>
          ))}
        </select>
      </label>

      <div className="ml-auto flex items-baseline gap-2 rounded-lg bg-slate-900 px-4 py-1 text-white" aria-live="polite">
        <span className="text-sm uppercase tracking-wider text-slate-300">tick</span>
        <span className="font-mono text-2xl font-bold tabular-nums">{tick}</span>
        {sim.finished && <span className="text-sm font-semibold text-green-300">done</span>}
      </div>
    </div>
  )
}
