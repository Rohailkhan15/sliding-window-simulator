import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_CONFIG, efficiency, type Protocol, type SimConfig } from './engine/types'
import { SPEED_OPTIONS, useSimulation } from './sim/useSimulation'
import { NUMERIC_FIELDS, formatField } from './sim/configFields'

/**
 * Phase 2: the clock and controls, proven with a plain text dump.
 * Deliberately unstyled; the visual layers are built on top in later phases.
 */
export default function App() {
  const [config, setConfig] = useState<SimConfig>(DEFAULT_CONFIG)
  const configs = useMemo(() => [config], [config])
  const sim = useSimulation(configs)
  const snap = sim.snapshots[0]

  // Keyboard control matters in the viva: the examiner asks "and the next tick?"
  // and the presenter should not have to hunt for a button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (e.code === 'Space') { e.preventDefault(); sim.togglePlay() }
      else if (e.code === 'ArrowRight' || e.key === 's') { e.preventDefault(); sim.step() }
      else if (e.key === 'e') sim.runToEnd()
      else if (e.key === 'r') sim.reset()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sim])

  const update = <K extends keyof SimConfig>(key: K, value: SimConfig[K]) =>
    setConfig((c) => ({ ...c, [key]: value }))

  return (
    <main className="p-4 font-mono text-sm">
      <h1 className="text-lg font-bold">Sliding Window Simulator: Phase 2 clock test</h1>

      <section className="mt-3 flex flex-wrap gap-2">
        <button className="border px-2" onClick={sim.togglePlay} disabled={sim.finished}>
          {sim.playing ? 'Pause' : 'Play'} [Space]
        </button>
        <button className="border px-2" onClick={sim.step} disabled={sim.finished}>Step [→]</button>
        <button className="border px-2" onClick={sim.runToEnd} disabled={sim.finished}>Run to end [E]</button>
        <button className="border px-2" onClick={sim.reset}>Reset [R]</button>
        <label>
          Speed{' '}
          <select className="border" value={sim.speed} onChange={(e) => sim.setSpeed(Number(e.target.value))}>
            {SPEED_OPTIONS.map((s) => <option key={s} value={s}>{s} ticks/s</option>)}
          </select>
        </label>
      </section>

      <section className="mt-3 grid max-w-xl grid-cols-[10rem_1fr_4rem] items-center gap-x-2">
        <span>Protocol</span>
        <select className="border" value={config.protocol} onChange={(e) => update('protocol', e.target.value as Protocol)}>
          <option value="GBN">Go-Back-N</option>
          <option value="SR">Selective Repeat</option>
        </select>
        <span />
        {NUMERIC_FIELDS.map((f) => (
          <label key={f.key} className="contents">
            <span>{f.label}</span>
            <input
              type="range" min={f.min} max={f.max} step={f.step} value={config[f.key]}
              onChange={(e) => update(f.key, Number(e.target.value))}
            />
            <span>{formatField(f, config[f.key])}</span>
          </label>
        ))}
      </section>

      {snap && (
        <pre className="mt-3 whitespace-pre-wrap">
{`clock     ${sim.clock.toFixed(2)}
time      ${snap.time}
base      ${snap.base}
nextSeq   ${snap.nextSeq}
rcvBase   ${snap.rcvBase}
finished  ${snap.finished}
playing   ${sim.playing}

sender    ${snap.sender.map((s) => `${s.seq}:${s.state[0]}`).join(' ')}
timers    ${snap.sender.filter((s) => s.timerExpiry !== null).map((s) => `${s.seq}@${s.timerExpiry}`).join(' ') || '-'}
receiver  ${snap.receiver.map((r) => `${r.seq}:${r.state[0]}`).join(' ')}

in channel:
${snap.frames.map((f) => {
  const progress = Math.min(1, Math.max(0, (sim.clock - f.departTime) / (f.arriveTime - f.departTime)))
  return `  ${f.kind.padEnd(4)} seq=${f.seq} try=${f.attempt}${f.isRetransmission ? ' RETX' : ''}${f.lost ? ` LOST@${f.lossPoint.toFixed(2)}` : ''}  ${f.departTime}→${f.arriveTime}  ${(progress * 100).toFixed(0)}%`
}).join('\n') || '  (empty)'}

stats     ${JSON.stringify(snap.stats)}
efficiency ${(efficiency(snap.stats) * 100).toFixed(1)}%

last events:
${snap.events.slice(-12).map((e) => `  t=${String(e.time).padStart(3)} [${e.label.padEnd(8)}] ${e.text}`).join('\n')}`}
        </pre>
      )}
    </main>
  )
}
