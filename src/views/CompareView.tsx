import { useState, type ReactNode } from 'react'
import type { Protocol, SimConfig, SimSnapshot } from '../engine/types'
import { efficiency } from '../engine/types'
import { deathTime } from '../sim/frameTiming'
import { Legend } from '../ui/Legend'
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

/** First-attempt DATA losses each protocol has actually suffered by `clock`. */
function firstLosses(snap: SimSnapshot, clock: number): number[] {
  return snap.history
    .filter((f) => f.kind === 'DATA' && f.lost && f.attempt === 1 && clock >= deathTime(f))
    .map((f) => f.seq)
    .sort((a, b) => a - b)
}

function Scoreboard({ gbn, sr, clock }: { gbn: SimSnapshot; sr: SimSnapshot; clock: number }) {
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
    <section aria-label="Scoreboard" className="flex min-w-0 flex-col gap-3 rounded-md border border-primary bg-primary-container p-4 text-white lg:max-xl:order-1">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-display text-headline-md">Scoreboard</h2>
        <p className="text-body-md">✓ better</p>
      </header>
      <div className="flex items-center justify-between border-b border-inverse-primary/40 pb-2 text-label-lg">
        <span>Go-Back-N</span>
        <span>Selective Repeat</span>
      </div>
      <dl className="flex flex-1 flex-col justify-between gap-2">
        {rows.map((r, i) => {
          const differ = r.gbn !== null && r.sr !== null && r.gbn !== r.sr
          const gWins = differ && (r.better === 'lower' ? r.gbn! < r.sr! : r.gbn! > r.sr!)
          const fmt = (v: number | null) => (v === null ? '–' : (r.format ?? String)(v))
          const left = <Score side="left" value={fmt(r.gbn)} wins={gWins} />
          const right = <Score side="right" value={fmt(r.sr)} wins={differ && !gWins} />
          if (i > 0) {
            return (
              <div key={r.label} className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-2">
                <dd className="font-mono text-mono-md">{left}</dd>
                <dt className="order-first col-start-2 row-start-1 text-center text-label-sm">{r.label}</dt>
                <dd className="flex justify-end font-mono text-mono-md">{right}</dd>
              </div>
            )
          }
          return (
            <div key={r.label} className="flex flex-col gap-1">
              <dt className="text-center text-label-sm">{r.label}</dt>
              <dd className="flex items-center justify-between font-mono text-mono-lg">
                {left}
                {right}
              </dd>
              {/* Mirrored from a shared centre, both on a 0-100% scale, so the lengths compare directly. */}
              <dd className="grid h-2.5 grid-cols-2 gap-1" aria-hidden>
                <span className="flex justify-end overflow-hidden rounded-l-full bg-primary">
                  <span className="bg-inverse-primary transition-[width] duration-200" style={{ width: `${(r.gbn ?? 0) * 100}%` }} />
                </span>
                <span className="flex overflow-hidden rounded-r-full bg-primary">
                  <span className="bg-secondary-container transition-[width] duration-200" style={{ width: `${(r.sr ?? 0) * 100}%` }} />
                </span>
              </dd>
            </div>
          )
        })}
        {/*
          The viva question "is the comparison fair?", answered on screen: losses are
          a hash of (seed, kind, seq, attempt), so a packet's first transmission dies
          for both protocols or for neither. Two lines are reserved so a long list
          cannot resize the row mid-run.
        */}
        <div className="flex flex-col gap-1 border-t border-inverse-primary/40 pt-2">
          <dt className="text-center text-label-sm">Lost on first try (same for both)</dt>
          <dd className="grid min-h-9 grid-cols-2 gap-4 font-mono text-mono-md">
            {[gbn, sr].map((x) => (
              <span key={x.protocol} className="last:text-right">
                {firstLosses(x, clock).join(', ') || '–'}
              </span>
            ))}
          </dd>
        </div>
      </dl>
    </section>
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
  /** The two control cards, placed here because they share rows with the lanes. */
  scenario: ReactNode
  params: ReactNode
}

export function CompareView({ gbn, sr, clock, config, view, scenario, params }: CompareViewProps) {
  // One trace at a time: two half-height logs were too short to read.
  const [trace, setTrace] = useState<Protocol>('GBN')
  const traced = trace === 'GBN' ? gbn : sr
  const lane = (snap: SimSnapshot) => <Apparatus snap={snap} clock={clock} config={config} {...view} heading={<LaneHeading snap={snap} />} />

  return (
    <>
      <div className="card flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4 lg:col-span-full">
        <Legend />
        <ViewToggles {...view} />
      </div>
      {scenario}
      {lane(gbn)}
      <Scoreboard gbn={gbn} sr={sr} clock={clock} />
      {params}
      {lane(sr)}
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
    </>
  )
}
