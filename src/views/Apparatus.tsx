import type { ReactNode } from 'react'
import type { Protocol, SimConfig, SimSnapshot } from '../engine/types'
import { Icon } from '../ui/icons'
import { Legend } from '../ui/Legend'
import { PROTOCOL_NAME } from '../ui/protocol'
import { ChannelView, ViewToggles, type ChannelMode } from './ChannelPanel'
import type { CameraPreset } from './channel3d/scene'
import { ReceiverRow, SenderRow } from './WindowStrips'

const RULES: Record<Protocol, string> = {
  GBN: 'One timer on the oldest unacknowledged packet. The receiver accepts only the next packet in order and discards the rest.',
  SR: 'A timer per packet. The receiver buffers out-of-order packets inside its window and acknowledges each one individually.',
}

/** Protocol choice, with the rule that choice puts in force stated beside it. */
export function ProtocolBar({ value, onChange }: { value: Protocol; onChange: (p: Protocol) => void }) {
  return (
    <div className="card flex flex-wrap items-center gap-x-5 gap-y-3 p-4">
      <div role="radiogroup" aria-label="Protocol" className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-high p-1">
        {(['GBN', 'SR'] as const).map((p) => (
          <button
            key={p}
            role="radio"
            aria-checked={value === p}
            onClick={() => onChange(p)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-label-lg whitespace-nowrap transition-colors duration-[120ms] ${
              value === p ? `${p === 'GBN' ? 'bg-primary' : 'bg-secondary'} text-white` : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Icon name={p === 'GBN' ? 'layers' : 'tune'} />
            {PROTOCOL_NAME[p]}
          </button>
        ))}
      </div>
      <p className="min-w-[18rem] flex-1 text-body-md">{RULES[value]}</p>
    </div>
  )
}

/** "4..7", clamped to the packets that exist; the last window shrinks as the run ends. */
function windowRange(from: number, size: number, total: number): string {
  if (from >= total) return 'done'
  const last = Math.min(from + size, total) - 1
  return last === from ? `${from}` : `${from}..${last}`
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
  /** Compare's title and running totals. Its presence also selects the compact form, so two fit on one screen. */
  heading?: ReactNode
}

/**
 * Sender window, channel and receiver window in one card, stacked in the order
 * a frame meets them: one glance reads "what may be sent, what is in the wire,
 * what has arrived".
 */
export function Apparatus({ snap, clock, config, mode, onMode, preset, onPreset, webgl, heading }: ApparatusProps) {
  const compact = heading !== undefined
  const total = snap.sender.length
  const n = config.windowSize
  const usable = Math.max(0, Math.min(snap.base + n, total) - snap.nextSeq)
  const row = `grid items-center gap-3 ${compact ? 'grid-cols-[5.5rem_minmax(0,1fr)]' : 'grid-cols-[7.5rem_minmax(0,1fr)]'}`
  const facts = 'font-mono text-mono-sm text-on-surface-variant'

  return (
    <section className={`card flex flex-col ${compact ? 'gap-2 p-4' : 'gap-4 p-5'}`} aria-label={`${PROTOCOL_NAME[snap.protocol]} channel`}>
      {heading}

      <div className={row}>
        {compact ? (
          <span className="font-mono text-mono-sm text-primary">Sender {windowRange(snap.base, n, total)}</span>
        ) : (
          <div className="flex flex-col">
            <span className="text-label-lg text-primary">Sender</span>
            <span className={facts}>base {snap.base}, next {snap.nextSeq}</span>
            <span className={facts}>can send {usable}</span>
          </div>
        )}
        <SenderRow snap={snap} clock={clock} windowSize={n} timeout={config.timeout} compact={compact} />
      </div>

      <ChannelView
        snap={snap}
        clock={clock}
        timeout={config.timeout}
        mode={mode}
        preset={preset}
        height={compact ? 160 : 260}
        controls={!compact && <ViewToggles mode={mode} onMode={onMode} preset={preset} onPreset={onPreset} webgl={webgl} />}
      />

      <div className={row}>
        {compact ? (
          <span className="font-mono text-mono-sm text-secondary">
            {snap.rcvBase >= total ? 'all received' : snap.protocol === 'GBN' ? `expects ${snap.rcvBase}` : `rcv win ${windowRange(snap.rcvBase, n, total)}`}
          </span>
        ) : (
          <div className="flex flex-col">
            <span className="text-label-lg text-secondary">Receiver</span>
            <span className={facts}>{snap.rcvBase >= total ? 'all received' : `expects ${snap.rcvBase}`}</span>
          </div>
        )}
        <ReceiverRow snap={snap} windowSize={n} compact={compact} />
      </div>

      {!compact && <Legend className="border-t border-outline-variant pt-4" />}
    </section>
  )
}
