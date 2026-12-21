import type { ReactNode } from 'react'
import type { Protocol, SimConfig, SimSnapshot } from '../engine/types'
import { Legend } from '../ui/Legend'
import { C } from '../ui/palette'
import { PROTOCOL_NAME } from '../ui/protocol'
import { ChannelView, ViewToggles, type ChannelMode } from './ChannelPanel'
import type { CameraPreset } from './channel3d/scene'
import { ReceiverRow, SenderRow } from './WindowStrips'

/**
 * The apparatus: sender window, channel and receiver window fused into one
 * plate, stacked in the order a frame meets them. Splitting them into three
 * panels made the audience's eye hop between boxes; here one glance reads
 * "what may be sent, what is in the wire, what has arrived".
 */

const RULES: Record<Protocol, string> = {
  GBN: 'One timer on the oldest unacknowledged packet. The receiver takes only the next packet in order and bins the rest.',
  SR: 'A timer per packet. The receiver buffers out-of-order packets inside its window and acknowledges each one.',
}

export function ProtocolSwitch({ value, onChange }: { value: Protocol; onChange: (p: Protocol) => void }) {
  return (
    <div role="radiogroup" aria-label="Protocol" className="flex rounded-[5px] border border-hair bg-well p-0.5">
      {(['GBN', 'SR'] as const).map((p) => (
        <button
          key={p}
          role="radio"
          aria-checked={value === p}
          onClick={() => onChange(p)}
          className={`flex items-center gap-2 rounded-[4px] px-3 py-1.5 text-[16px] font-semibold whitespace-nowrap transition-colors ${
            value === p ? 'bg-plate text-ink shadow-[0_0_0_1px_var(--color-hair)]' : 'text-graphite hover:text-ink'
          }`}
        >
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: p === 'GBN' ? C.gbn : C.sr }} />
          {PROTOCOL_NAME[p]}
        </button>
      ))}
    </div>
  )
}

/** The left gutter: what this row is, and the numbers that define it right now. */
function Gutter({ name, facts }: { name: string; facts: [string, number][] }) {
  return (
    <div className="flex w-[5.5rem] shrink-0 flex-col justify-center pr-2 @3xl:w-[6.5rem] @3xl:pr-3">
      <div className="text-[15px] font-semibold text-ink">{name}</div>
      <dl className="mt-0.5 grid grid-cols-[auto_auto] justify-start gap-x-2 text-[12.5px] leading-[1.35] text-graphite">
        {facts.map(([k, v]) => (
          <div key={k} className="contents">
            <dt>{k}</dt>
            <dd className="font-semibold text-ink tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

interface ApparatusProps {
  snap: SimSnapshot
  clock: number
  config: SimConfig
  mode: ChannelMode
  onMode: (m: ChannelMode) => void
  preset: CameraPreset
  onPreset: (p: CameraPreset) => void
  webgl: boolean
  /** Left of the header: the protocol switch on Simulate, a name plate on Compare. */
  heading: ReactNode
  /** Right of the header, before the view switches: Compare's running totals. */
  status?: ReactNode
  channelHeight?: number
  compact?: boolean
  showToggles?: boolean
  showLegend?: boolean
  accent?: string
}

export function Apparatus({
  snap,
  clock,
  config,
  mode,
  onMode,
  preset,
  onPreset,
  webgl,
  heading,
  status,
  channelHeight = 270,
  compact = false,
  showToggles = true,
  showLegend = true,
  accent,
}: ApparatusProps) {
  const usable = Math.max(0, Math.min(snap.base + config.windowSize, snap.sender.length) - snap.nextSeq)
  return (
    <section
      // A container: the apparatus adapts to its own width, which differs between Simulate and Compare.
      className="@container flex flex-col rounded-md border border-hair bg-plate"
      style={accent ? { boxShadow: `inset 4px 0 0 ${accent}` } : undefined}
      aria-label={`${PROTOCOL_NAME[snap.protocol]} apparatus`}
    >
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hair-soft px-4 py-2.5">
        {heading}
        {status ?? <p className="hidden min-w-[16rem] flex-1 text-[14px] leading-snug text-graphite @3xl:block">{RULES[snap.protocol]}</p>}
      </header>

      <div className={`flex flex-col px-4 ${compact ? 'gap-1 py-2' : 'gap-2 py-3'}`}>
        <div className="flex items-stretch">
          <Gutter name="Sender" facts={[['base', snap.base], ['next', snap.nextSeq], ['can send', usable]]} />
          <div className="min-w-0 flex-1 pt-1">
            <SenderRow snap={snap} clock={clock} windowSize={config.windowSize} timeout={config.timeout} compact={compact} />
          </div>
        </div>

        <ChannelView
          snap={snap}
          clock={clock}
          timeout={config.timeout}
          mode={mode}
          preset={preset}
          height={channelHeight}
          controls={showToggles && <ViewToggles mode={mode} onMode={onMode} preset={preset} onPreset={onPreset} webgl={webgl} />}
        />

        <div className="flex items-stretch">
          <Gutter name="Receiver" facts={[['expects', snap.rcvBase]]} />
          <div className="min-w-0 flex-1 pt-1">
            <ReceiverRow snap={snap} windowSize={config.windowSize} compact={compact} />
          </div>
        </div>
      </div>

      {showLegend && <Legend className="border-t border-hair-soft px-4 py-2" />}
    </section>
  )
}
