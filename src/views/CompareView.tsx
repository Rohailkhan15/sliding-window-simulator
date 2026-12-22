import { useState } from 'react'
import type { Protocol, SimConfig, SimSnapshot } from '../engine/types'
import { efficiency } from '../engine/types'
import { deathTime } from '../sim/frameTiming'
import { Legend } from '../ui/Legend'
import { RailCard } from '../ui/Panel'
import { PROTOCOL_NAME } from '../ui/protocol'
import { Apparatus } from './Apparatus'
import { ViewToggles, type ChannelMode } from './ChannelPanel'
import type { CameraPreset } from './channel3d/scene'
import { EventLog } from './EventLog'

/** Just the name: the scoreboard beside the lanes holds every total. */
function LaneHeading({ snap }: { snap: SimSnapshot }) {
  const gbn = snap.protocol === 'GBN'
  return (
    <h2 className={`flex items-center gap-2 font-display text-headline-md ${gbn ? 'text-primary' : 'text-secondary'}`}>
      <span className={`h-3 w-3 rounded-full ${gbn ? 'bg-primary' : 'bg-secondary'}`} />
      {PROTOCOL_NAME[snap.protocol]}
    </h2>
  )
}

interface Measure {
  label: string
  gbn: number | null
  sr: number | null
  better: 'lower' | 'higher'
  format?: (v: number) => string
}

function Score({ value, wins, side }: { value: string; wins: boolean; side: 'left' | 'right' }) {
  const mark = wins && <span className="text-inverse-primary" aria-label="better">✓</span>
  return (
    <span className={`flex items-baseline gap-1.5 ${wins ? 'font-bold' : ''}`}>
      {side === 'right' && mark}
      {value}
      {side === 'left' && mark}
    </span>
  )
}

function Scoreboard({ gbn, sr }: { gbn: SimSnapshot; sr: SimSnapshot }) {
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`
  const eff = (s: SimSnapshot) => (s.stats.dataSent ? efficiency(s.stats) : null)
  const rows: Measure[] = [
    { label: 'Efficiency', gbn: eff(gbn), sr: eff(sr), better: 'higher', format: pct },
    { label: 'Data frames sent', gbn: gbn.stats.dataSent, sr: sr.stats.dataSent, better: 'lower' },
    { label: 'Retransmissions', gbn: gbn.stats.retransmissions, sr: sr.stats.retransmissions, better: 'lower' },
    { label: 'Timeouts', gbn: gbn.stats.timeouts, sr: sr.stats.timeouts, better: 'lower' },
    { label: 'Good frames discarded', gbn: gbn.stats.discarded, sr: sr.stats.discarded, better: 'lower' },
    { label: 'Finished at tick', gbn: gbn.stats.finishTime, sr: sr.stats.finishTime, better: 'lower' },
  ]
  return (
    <section className="flex flex-col gap-4 rounded-md border border-primary bg-primary-container p-5 text-white">
      <header className="flex flex-col gap-1">
        <h2 className="font-display text-headline-md">Scoreboard</h2>
        <p className="text-body-md">✓ marks the better result.</p>
      </header>
      <div className="flex items-center justify-between border-b border-inverse-primary/40 pb-2 text-label-lg">
        <span>Go-Back-N</span>
        <span>Selective Repeat</span>
      </div>
      <dl className="flex flex-col gap-3">
        {rows.map((r, i) => {
          const differ = r.gbn !== null && r.sr !== null && r.gbn !== r.sr
          const gWins = differ && (r.better === 'lower' ? r.gbn! < r.sr! : r.gbn! > r.sr!)
          const fmt = (v: number | null) => (v === null ? '–' : (r.format ?? String)(v))
          return (
            <div key={r.label} className="flex flex-col gap-1">
              <dt className="text-center text-label-sm">{r.label}</dt>
              <dd className={`flex items-center justify-between font-mono ${i === 0 ? 'text-mono-lg' : 'text-mono-md'}`}>
                <Score side="left" value={fmt(r.gbn)} wins={gWins} />
                <Score side="right" value={fmt(r.sr)} wins={differ && !gWins} />
              </dd>
              {i === 0 && (
                // Mirrored from a shared centre, both on a 0-100% scale, so the lengths compare directly.
                <dd className="grid h-2.5 grid-cols-2 gap-1" aria-hidden>
                  <span className="flex justify-end overflow-hidden rounded-l-full bg-primary">
                    <span className="bg-inverse-primary transition-[width] duration-200" style={{ width: `${(r.gbn ?? 0) * 100}%` }} />
                  </span>
                  <span className="flex overflow-hidden rounded-r-full bg-primary">
                    <span className="bg-secondary-container transition-[width] duration-200" style={{ width: `${(r.sr ?? 0) * 100}%` }} />
                  </span>
                </dd>
              )}
            </div>
          )
        })}
      </dl>
    </section>
  )
}

/** First-attempt DATA losses each protocol has actually suffered by `clock`. */
function firstLosses(snap: SimSnapshot, clock: number): number[] {
  return snap.history
    .filter((f) => f.kind === 'DATA' && f.lost && f.attempt === 1 && clock >= deathTime(f))
    .map((f) => f.seq)
    .sort((a, b) => a - b)
}

/**
 * The viva question "is the comparison fair?", answered on screen: losses are
 * a hash of (seed, kind, seq, attempt), so the first transmission of a given
 * packet dies for both protocols or for neither.
 */
function Fairness({ gbn, sr, clock }: { gbn: SimSnapshot; sr: SimSnapshot; clock: number }) {
  return (
    <RailCard title="Same channel for both" note="Packets lost on their first try.">
      <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-body-md">
        {[gbn, sr].map((s) => {
          const lost = firstLosses(s, clock)
          return (
            <div key={s.protocol} className="contents">
              <dt>{PROTOCOL_NAME[s.protocol]}</dt>
              <dd className={`text-right font-mono text-mono-md ${lost.length ? 'text-packet-lost' : 'text-on-surface-variant'}`}>
                {lost.length ? lost.join(', ') : s.finished ? 'none' : 'none yet'}
              </dd>
            </div>
          )
        })}
      </dl>
    </RailCard>
  )
}

interface ViewProps {
  mode: ChannelMode
  onMode: (m: ChannelMode) => void
  preset: CameraPreset
  onPreset: (p: CameraPreset) => void
  webgl: boolean
}

interface CompareViewProps {
  gbn: SimSnapshot
  sr: SimSnapshot
  clock: number
  config: SimConfig
  view: ViewProps
}

export function CompareView({ gbn, sr, clock, config, view }: CompareViewProps) {
  // One trace at a time: two half-height logs were too short to read.
  const [trace, setTrace] = useState<Protocol>('GBN')
  const traced = trace === 'GBN' ? gbn : sr

  return (
    <>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="card flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-3.5">
          <p className="min-w-[18rem] flex-1 text-body-md">
            Same clock, same losses. Watch what each protocol resends.
          </p>
          <ViewToggles {...view} />
        </div>
        {[gbn, sr].map((snap) => (
          <Apparatus key={snap.protocol} snap={snap} clock={clock} config={config} {...view} heading={<LaneHeading snap={snap} />} />
        ))}
        <Legend className="px-1" />
      </div>

      <aside aria-label="Readouts" className="flex min-w-0 flex-col gap-5">
        <Scoreboard gbn={gbn} sr={sr} />
        <Fairness gbn={gbn} sr={sr} clock={clock} />
        <EventLog
          events={traced.events}
          tick={traced.time}
          aside={
            <div role="radiogroup" aria-label="Which trace" className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container p-0.5">
              {(['GBN', 'SR'] as const).map((p) => (
                <button
                  key={p}
                  role="radio"
                  aria-checked={trace === p}
                  aria-label={PROTOCOL_NAME[p]}
                  onClick={() => setTrace(p)}
                  className={`rounded-full px-2.5 py-1 text-label-sm transition-colors ${
                    trace === p ? `${p === 'GBN' ? 'bg-primary' : 'bg-secondary'} text-white` : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          }
        />
      </aside>
    </>
  )
}
