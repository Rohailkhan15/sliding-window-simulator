import { useState } from 'react'
import type { Protocol, SimConfig, SimSnapshot } from '../engine/types'
import { efficiency } from '../engine/types'
import { deathTime } from '../sim/frameTiming'
import { Legend } from '../ui/Legend'
import { C } from '../ui/palette'
import { RailSection } from '../ui/Panel'
import { PROTOCOL_NAME } from '../ui/protocol'
import { Apparatus } from './Apparatus'
import { ViewToggles, type ChannelMode } from './ChannelPanel'
import type { CameraPreset } from './channel3d/scene'
import { EventLog } from './EventLog'

const IDENT: Record<Protocol, string> = { GBN: C.gbn, SR: C.sr }

export function ProtocolBadge({ protocol, short = false }: { protocol: Protocol; short?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: IDENT[protocol] }} />
      {short ? protocol : PROTOCOL_NAME[protocol]}
    </span>
  )
}

/** Running totals in the apparatus header, so each plate says how it is doing. */
function LaneTotals({ snap }: { snap: SimSnapshot }) {
  const s = snap.stats
  const items: [string, number, string | undefined][] = [
    ['sent', s.dataSent, undefined],
    ['resent', s.retransmissions, s.retransmissions ? C.retx : undefined],
    ['binned', s.discarded, s.discarded ? C.lost : undefined],
    ['delivered', s.delivered, s.delivered ? C.ack : undefined],
  ]
  return (
    <dl className="flex flex-wrap items-baseline gap-x-4 text-[14px] text-graphite">
      {items.map(([k, v, mark]) => (
        <div key={k} className="flex items-baseline gap-1.5">
          <span className="h-2 w-2 self-center rounded-[2px]" style={{ background: mark ?? C.line }} />
          <dt>{k}</dt>
          <dd className="text-[16px] font-semibold text-ink tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

type Better = 'lower' | 'higher'

interface Measure {
  label: string
  gbn: number | null
  sr: number | null
  better: Better
  format?: (v: number) => string
}

/**
 * A mirrored bar per measure: Go-Back-N grows left from the spine, Selective
 * Repeat grows right. Lengths share one scale per row, so the eye compares
 * them directly; the better figure is set heavier with a check.
 */
function Scoreboard({ gbn, sr }: { gbn: SimSnapshot; sr: SimSnapshot }) {
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`
  const rows: Measure[] = [
    { label: 'Efficiency', gbn: gbn.stats.dataSent ? efficiency(gbn.stats) : null, sr: sr.stats.dataSent ? efficiency(sr.stats) : null, better: 'higher', format: pct },
    { label: 'DATA frames sent', gbn: gbn.stats.dataSent, sr: sr.stats.dataSent, better: 'lower' },
    { label: 'Retransmissions', gbn: gbn.stats.retransmissions, sr: sr.stats.retransmissions, better: 'lower' },
    { label: 'Timeouts', gbn: gbn.stats.timeouts, sr: sr.stats.timeouts, better: 'lower' },
    { label: 'Intact frames discarded', gbn: gbn.stats.discarded, sr: sr.stats.discarded, better: 'lower' },
    { label: 'Delivered', gbn: gbn.stats.delivered, sr: sr.stats.delivered, better: 'higher' },
    { label: 'Finished at tick', gbn: gbn.stats.finishTime, sr: sr.stats.finishTime, better: 'lower' },
  ]
  return (
    <RailSection title="Scoreboard" note="Same seed, same clock. A check marks the better figure so far.">
      <div className="mb-1 flex justify-between text-[14px] font-semibold">
        <ProtocolBadge protocol="GBN" />
        <ProtocolBadge protocol="SR" />
      </div>
      <dl className="flex flex-col">
        {rows.map((r) => {
          const both = r.gbn !== null && r.sr !== null
          const gWins = both && r.gbn !== r.sr && (r.better === 'lower' ? r.gbn! < r.sr! : r.gbn! > r.sr!)
          const sWins = both && r.gbn !== r.sr && !gWins
          const fmt = (v: number | null) => (v === null ? '–' : (r.format ?? String)(v))
          const max = Math.max(r.gbn ?? 0, r.sr ?? 0) || 1
          return (
            <div key={r.label} className="border-b border-hair-soft py-1.5 last:border-b-0">
              <dt className="text-center text-[13px] text-graphite">{r.label}</dt>
              <dd className="grid grid-cols-[3.6rem_1fr_1fr_3.6rem] items-center gap-x-1.5">
                <span className={`text-left text-[15px] tabular-nums ${gWins ? 'font-bold text-ink' : 'text-ink-2'}`}>
                  {fmt(r.gbn)}
                  {gWins && <span className="ml-1 text-green-700">✓</span>}
                </span>
                <span className="flex h-2 justify-end overflow-hidden rounded-l-full bg-hair-soft">
                  <span className="h-full rounded-l-full transition-[width] duration-300" style={{ width: `${((r.gbn ?? 0) / max) * 100}%`, background: C.gbn }} />
                </span>
                <span className="flex h-2 overflow-hidden rounded-r-full bg-hair-soft">
                  <span className="h-full rounded-r-full transition-[width] duration-300" style={{ width: `${((r.sr ?? 0) / max) * 100}%`, background: C.sr }} />
                </span>
                <span className={`text-right text-[15px] tabular-nums ${sWins ? 'font-bold text-ink' : 'text-ink-2'}`}>
                  {sWins && <span className="mr-1 text-green-700">✓</span>}
                  {fmt(r.sr)}
                </span>
              </dd>
            </div>
          )
        })}
      </dl>
    </RailSection>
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
  const g = firstLosses(gbn, clock)
  const s = firstLosses(sr, clock)
  const list = (xs: number[], done: boolean) => (xs.length ? xs.join(', ') : done ? 'none' : 'none yet')
  return (
    <RailSection title="Same channel for both" note="Packets whose first transmission was destroyed. Loss is a hash of the frame's identity, so the lists can only ever agree.">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
        <dt><ProtocolBadge protocol="GBN" /></dt>
        <dd className="font-semibold text-red-700 tabular-nums">{list(g, gbn.finished)}</dd>
        <dt><ProtocolBadge protocol="SR" /></dt>
        <dd className="font-semibold text-red-700 tabular-nums">{list(s, sr.finished)}</dd>
      </dl>
    </RailSection>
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

  const lane = (snap: SimSnapshot) => (
    <Apparatus
      snap={snap}
      clock={clock}
      config={config}
      {...view}
      compact
      channelHeight={170}
      showToggles={false}
      showLegend={false}
      accent={IDENT[snap.protocol]}
      heading={<h2 className="text-[17px] font-semibold text-ink"><ProtocolBadge protocol={snap.protocol} /></h2>}
      status={<LaneTotals snap={snap} />}
    />
  )

  return (
    <>
      <div className="flex min-w-0 flex-col gap-3 xl:overflow-y-auto [&>*]:shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-[60ch] text-[15px] text-ink-2">
            Both protocols on one clock and one loss schedule. Step to a timeout and watch Go-Back-N resend its whole window while Selective
            Repeat resends a single packet.
          </p>
          <ViewToggles {...view} />
        </div>
        {lane(gbn)}
        {lane(sr)}
        <Legend className="px-1" />
      </div>

      <div className="flex min-h-0 flex-col gap-6 max-xl:h-[52rem] xl:overflow-y-auto xl:pr-1 [&>*]:shrink-0">
        <Scoreboard gbn={gbn} sr={sr} />
        <Fairness gbn={gbn} sr={sr} clock={clock} />
        <div className="flex min-h-[16rem] flex-1 flex-col">
          <div role="radiogroup" aria-label="Which trace" className="mb-2 flex rounded-[5px] border border-hair bg-well p-0.5">
            {(['GBN', 'SR'] as const).map((p) => (
              <button
                key={p}
                role="radio"
                aria-checked={trace === p}
                onClick={() => setTrace(p)}
                className={`flex-1 rounded-[4px] px-2 py-1 text-[14px] font-semibold transition-colors ${
                  trace === p ? 'bg-plate text-ink shadow-[0_0_0_1px_var(--color-hair)]' : 'text-graphite hover:text-ink'
                }`}
              >
                <ProtocolBadge protocol={p} />
              </button>
            ))}
          </div>
          <EventLog events={traced.events} tick={traced.time} title={`${PROTOCOL_NAME[trace]} trace`} />
        </div>
      </div>
    </>
  )
}
