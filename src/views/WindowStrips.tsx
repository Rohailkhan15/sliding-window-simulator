import type { ReceiverSlot, SenderSlot, SimSnapshot } from '../engine/types'
import { Panel } from '../ui/Panel'

/**
 * Cells are laid out with no gap so the window bracket can be positioned in
 * plain percentages and always line up with the cells it covers.
 */

interface BracketProps {
  from: number
  size: number
  total: number
  label: string
}

function Bracket({ from, size, total, label }: BracketProps) {
  const start = Math.min(from, total)
  const end = Math.min(from + size, total)
  if (end <= start) return null
  return (
    <div
      className="pointer-events-none absolute -top-1 -bottom-1 rounded-lg border-[3px] border-violet-700 transition-[left,width] duration-300 ease-out"
      style={{ left: `${(start / total) * 100}%`, width: `${((end - start) / total) * 100}%` }}
    >
      <span className="absolute -top-3 left-1 rounded bg-violet-700 px-1.5 text-xs font-bold leading-5 text-white">
        {label}
      </span>
    </div>
  )
}

function senderCellClass(s: SenderSlot): string {
  if (s.state === 'acked') return 'bg-green-600 text-white border-green-700'
  if (s.state === 'inflight') {
    return s.attempts > 1 ? 'bg-amber-500 text-slate-950 border-amber-700' : 'bg-blue-600 text-white border-blue-700'
  }
  return 'bg-slate-100 text-slate-500 border-slate-300'
}

function receiverCellClass(r: ReceiverSlot): string {
  switch (r.state) {
    case 'delivered':
      return 'bg-green-600 text-white border-green-700'
    case 'buffered':
      return 'bg-blue-100 text-blue-800 border-blue-600 border-dashed'
    case 'discarded':
      return 'bg-red-600 text-white border-red-700'
    default:
      return 'bg-slate-100 text-slate-500 border-slate-300'
  }
}

const RECEIVER_CAPTION: Record<ReceiverSlot['state'], string> = {
  none: '',
  delivered: 'deliv.',
  buffered: 'buffer',
  discarded: 'binned',
}

interface TimerBarProps {
  slot: SenderSlot
  clock: number
  timeout: number
}

/** Error control made visible: the bar drains as the retransmission timer runs. */
function TimerBar({ slot, clock, timeout }: TimerBarProps) {
  if (slot.timerExpiry === null || slot.timerStart === null) return <div className="h-5" />
  // A timer can be armed for a frame still queued behind others on the link;
  // it holds full until that frame actually leaves.
  const remaining = Math.max(0, slot.timerExpiry - Math.max(clock, slot.timerStart))
  const fraction = Math.min(1, remaining / timeout)
  const urgent = fraction < 0.25
  return (
    <div className="flex h-5 flex-col items-center justify-center gap-0.5 px-1" title={`timer fires at t=${slot.timerExpiry}`}>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full ${urgent ? 'bg-amber-500' : 'bg-slate-700'}`} style={{ width: `${fraction * 100}%` }} />
      </div>
      <span className={`font-mono text-[11px] leading-none tabular-nums ${urgent ? 'font-bold text-amber-700' : 'text-slate-600'}`}>
        {Math.ceil(remaining)}
      </span>
    </div>
  )
}

interface StripProps {
  snap: SimSnapshot
  clock: number
  windowSize: number
  timeout: number
}

export function SenderStrip({ snap, clock, windowSize, timeout }: StripProps) {
  const total = snap.sender.length
  const usable = Math.max(0, Math.min(snap.base + windowSize, total) - snap.nextSeq)
  const timerNote = snap.protocol === 'GBN' ? 'one timer, on the oldest unACKed packet' : 'one timer per packet'
  return (
    <Panel
      title="Sender window: flow control"
      hint={`At most N = ${windowSize} unacknowledged packets. The bracket slides when the oldest is ACKed. Timers: ${timerNote}.`}
      aside={
        <div className="shrink-0 text-right font-mono text-sm text-slate-700">
          base <b className="text-slate-900">{snap.base}</b> · nextSeq <b className="text-slate-900">{snap.nextSeq}</b> · can send <b className="text-slate-900">{usable}</b>
        </div>
      }
    >
      <div className="relative mt-3">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {snap.sender.map((s) => (
            <div key={s.seq} className="flex flex-col px-0.5">
              <div className={`flex h-11 items-center justify-center rounded-md border-2 font-mono text-lg font-bold ${senderCellClass(s)}`}>
                {s.seq}
              </div>
              <TimerBar slot={s} clock={clock} timeout={timeout} />
            </div>
          ))}
        </div>
        <Bracket from={snap.base} size={windowSize} total={total} label={`window N=${windowSize}`} />
      </div>
    </Panel>
  )
}

export function ReceiverStrip({ snap, windowSize }: Omit<StripProps, 'clock' | 'timeout'>) {
  const total = snap.receiver.length
  const isGBN = snap.protocol === 'GBN'
  return (
    <Panel
      title="Receiver window"
      hint={
        isGBN
          ? 'Go-Back-N: accepts only the next expected packet. Anything else is thrown away, even if intact.'
          : `Selective Repeat: buffers out-of-order packets inside its own window of N = ${windowSize}, then delivers in order.`
      }
      aside={
        <div className="shrink-0 font-mono text-sm text-slate-700">
          expecting <b className="text-slate-900">{snap.rcvBase}</b>
        </div>
      }
    >
      <div className="relative mt-3">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {snap.receiver.map((r) => (
            <div key={r.seq} className="flex flex-col px-0.5">
              <div className={`flex h-11 items-center justify-center rounded-md border-2 font-mono text-lg font-bold ${receiverCellClass(r)}`}>
                {r.seq}
              </div>
              <span className="h-5 text-center text-[11px] leading-5 font-semibold text-slate-600">{RECEIVER_CAPTION[r.state]}</span>
            </div>
          ))}
        </div>
        <Bracket
          from={snap.rcvBase}
          size={isGBN ? 1 : windowSize}
          total={total}
          label={isGBN ? 'expects' : `rcv window N=${windowSize}`}
        />
      </div>
    </Panel>
  )
}
