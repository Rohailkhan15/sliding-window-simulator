import { useState } from 'react'
import type { Protocol, SimConfig, SimSnapshot } from '../engine/types'
import { efficiency } from '../engine/types'
import { deathTime } from '../sim/frameTiming'
import { C } from '../ui/palette'
import { Panel } from '../ui/Panel'
import type { CameraPreset } from './channel3d/scene'
import { ChannelView, ViewToggles, type ChannelMode } from './ChannelPanel'
import { hasWebGL } from './channelShared'
import { EventLog } from './EventLog'
import { ReceiverRow, SenderRow } from './WindowStrips'

const NAME: Record<Protocol, string> = { GBN: 'Go-Back-N', SR: 'Selective Repeat' }

export function ProtocolBadge({ protocol, short = false }: { protocol: Protocol; short?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-3 w-3 rounded-full" style={{ background: protocol === 'GBN' ? C.gbn : C.sr }} />
      {short ? protocol : NAME[protocol]}
    </span>
  )
}

interface LaneProps {
  snap: SimSnapshot
  clock: number
  config: SimConfig
  mode: ChannelMode
  preset: CameraPreset
}

/** One protocol, compact: sender row, channel, receiver row. */
function Lane({ snap, clock, config, mode, preset }: LaneProps) {
  const s = snap.stats
  return (
    <Panel
      title={NAME[snap.protocol]}
      aside={
        <div className="shrink-0 font-mono text-sm text-slate-700">
          sent <b className="text-slate-900">{s.dataSent}</b> · resent <b className="text-amber-700">{s.retransmissions}</b> · binned{' '}
          <b className="text-red-700">{s.discarded}</b> · delivered <b className="text-green-700">{s.delivered}</b>
        </div>
      }
      accent={snap.protocol === 'GBN' ? C.gbn : C.sr}
    >
      <div className="-mt-1 text-xs font-bold tracking-wide text-slate-500 uppercase">Sender</div>
      <SenderRow snap={snap} clock={clock} windowSize={config.windowSize} timeout={config.timeout} compact />
      <div className="mt-1">
        <ChannelView snap={snap} clock={clock} timeout={config.timeout} mode={mode} preset={preset} height={175} />
      </div>
      <div className="mt-1 text-xs font-bold tracking-wide text-slate-500 uppercase">Receiver</div>
      <ReceiverRow snap={snap} windowSize={config.windowSize} compact />
    </Panel>
  )
}

type Better = 'lower' | 'higher'

interface Row {
  label: string
  gbn: number | null
  sr: number | null
  better: Better
  format?: (v: number) => string
}

function Scoreboard({ gbn, sr }: { gbn: SimSnapshot; sr: SimSnapshot }) {
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`
  const rows: Row[] = [
    { label: 'DATA frames sent', gbn: gbn.stats.dataSent, sr: sr.stats.dataSent, better: 'lower' },
    { label: 'Retransmissions', gbn: gbn.stats.retransmissions, sr: sr.stats.retransmissions, better: 'lower' },
    { label: 'Timeouts', gbn: gbn.stats.timeouts, sr: sr.stats.timeouts, better: 'lower' },
    { label: 'Intact frames discarded', gbn: gbn.stats.discarded, sr: sr.stats.discarded, better: 'lower' },
    { label: 'Delivered', gbn: gbn.stats.delivered, sr: sr.stats.delivered, better: 'higher' },
    { label: 'Efficiency', gbn: gbn.stats.dataSent ? efficiency(gbn.stats) : null, sr: sr.stats.dataSent ? efficiency(sr.stats) : null, better: 'higher', format: pct },
    { label: 'Finished at tick', gbn: gbn.stats.finishTime, sr: sr.stats.finishTime, better: 'lower' },
  ]
  return (
    <Panel title="Scoreboard" hint="Same seed, same clock. ✓ marks the better figure so far.">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs tracking-wide text-slate-500 uppercase">
            <th className="py-1 font-semibold">Measure</th>
            <th className="py-1 text-right font-semibold"><ProtocolBadge protocol="GBN" short /></th>
            <th className="py-1 text-right font-semibold"><ProtocolBadge protocol="SR" short /></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const both = r.gbn !== null && r.sr !== null
            const gWins = both && r.gbn !== r.sr && (r.better === 'lower' ? r.gbn! < r.sr! : r.gbn! > r.sr!)
            const sWins = both && r.gbn !== r.sr && !gWins
            const fmt = (v: number | null) => (v === null ? '–' : (r.format ?? String)(v))
            return (
              <tr key={r.label} className="border-t border-slate-100">
                <td className="py-1.5 text-slate-700">{r.label}</td>
                <td className={`py-1.5 text-right font-mono text-base tabular-nums ${gWins ? 'font-extrabold text-slate-950' : 'text-slate-700'}`}>
                  {gWins && <span className="mr-1 text-green-700">✓</span>}
                  {fmt(r.gbn)}
                </td>
                <td className={`py-1.5 text-right font-mono text-base tabular-nums ${sWins ? 'font-extrabold text-slate-950' : 'text-slate-700'}`}>
                  {sWins && <span className="mr-1 text-green-700">✓</span>}
                  {fmt(r.sr)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Panel>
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
    <Panel title="Same channel for both" hint="Loss is a hash of the frame's identity, not a random stream.">
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
        <span className="font-semibold"><ProtocolBadge protocol="GBN" /></span>
        <span className="font-mono text-red-700">{list(g, gbn.finished)}</span>
        <span className="font-semibold"><ProtocolBadge protocol="SR" /></span>
        <span className="font-mono text-red-700">{list(s, sr.finished)}</span>
      </div>
      <p className="mt-1 text-xs text-slate-600">
        Sequence numbers whose <b>first</b> transmission was destroyed. A packet one protocol has not sent yet can only appear later; it never differs.
      </p>
    </Panel>
  )
}

interface CompareViewProps {
  gbn: SimSnapshot
  sr: SimSnapshot
  clock: number
  config: SimConfig
}

export function CompareView({ gbn, sr, clock, config }: CompareViewProps) {
  const [webgl] = useState(hasWebGL)
  const [mode, setMode] = useState<ChannelMode>(webgl ? '3d' : '2d')
  const [preset, setPreset] = useState<CameraPreset>('side')

  return (
    <>
      <div className="flex min-w-0 flex-col gap-3 xl:overflow-y-auto [&>*]:shrink-0">
        <div className="flex items-center justify-between gap-3 px-1">
          <p className="text-sm text-slate-700">
            Both protocols, <b>one clock, one seed</b>. Step and watch GBN resend a whole window where SR resends one packet.
          </p>
          <ViewToggles mode={mode} onMode={setMode} preset={preset} onPreset={setPreset} webgl={webgl} />
        </div>
        <Lane snap={gbn} clock={clock} config={config} mode={mode} preset={preset} />
        <Lane snap={sr} clock={clock} config={config} mode={mode} preset={preset} />
      </div>

      <div className="flex min-h-0 flex-col gap-3 max-xl:h-[48rem] xl:overflow-y-auto [&>section]:min-h-[14rem]">
        <div className="shrink-0">
          <Scoreboard gbn={gbn} sr={sr} />
        </div>
        <div className="shrink-0">
          <Fairness gbn={gbn} sr={sr} clock={clock} />
        </div>
        <EventLog events={gbn.events} tick={gbn.time} title="Go-Back-N trace" />
        <EventLog events={sr.events} tick={sr.time} title="Selective Repeat trace" />
      </div>
    </>
  )
}
