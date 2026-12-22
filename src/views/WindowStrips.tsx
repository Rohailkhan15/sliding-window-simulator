import { motion } from 'motion/react'
import type { ReceiverSlot, SenderSlot, SimSnapshot } from '../engine/types'
import { timerRemaining, TIMER_URGENT } from '../sim/frameTiming'

/**
 * Cells are laid out with no gap so the window bracket can be positioned in
 * plain percentages and always line up with the cells it covers.
 */

interface BracketProps {
  from: number
  size: number
  total: number
  side: 'sender' | 'receiver'
  /** Omitted in Compare, where the gutter already names the range. */
  label?: string
}

const BRACKET = {
  sender: { box: 'border-primary bg-surface-variant', tag: '-top-[22px] border border-primary bg-surface-lowest text-primary' },
  receiver: { box: 'border-secondary bg-secondary-container', tag: '-bottom-[22px] bg-secondary text-white' },
}

/** Drawn before the cells, which sit on top of its tinted fill. */
function Bracket({ from, size, total, side, label }: BracketProps) {
  const start = Math.min(from, total)
  const end = Math.min(from + size, total)
  if (end <= start) return null
  // A slightly under-damped spring: the small overshoot is what makes the eye
  // register "the window just slid". It always settles on the engine's value,
  // so a paused frame still shows the exact window.
  return (
    <motion.div
      className={`pointer-events-none absolute -top-1 -bottom-1 rounded-md border-2 ${BRACKET[side].box}`}
      initial={false}
      animate={{ left: `${(start / total) * 100}%`, width: `${((end - start) / total) * 100}%` }}
      transition={{ type: 'spring', stiffness: 260, damping: 19, mass: 0.9 }}
    >
      {label && (
        // Near the right end the tag hangs leftwards, so it never leaves the card.
        <span className={`absolute rounded-sm px-2 py-0.5 font-mono text-mono-sm font-semibold whitespace-nowrap ${start > total / 2 ? '-right-0.5' : '-left-0.5'} ${BRACKET[side].tag}`}>
          {label}
        </span>
      )}
    </motion.div>
  )
}

/**
 * One slot. Remounting on a state change replays a short pop, so the cell that
 * just changed catches the eye without the viewer scanning the whole row.
 */
function Cell({ className, changeKey, compact = false, children }: { className: string; changeKey: string; compact?: boolean; children: number }) {
  return (
    <motion.div
      key={changeKey}
      initial={{ scale: 0.82 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 520, damping: 18 }}
      className={`flex items-center justify-center rounded-sm font-mono tabular-nums ${compact ? 'h-8 text-[15px] font-semibold' : 'h-10 text-lg font-semibold'} ${className}`}
    >
      {children}
    </motion.div>
  )
}

/** Grey means not yet sent (or not yet arrived); the legend swatch matches. */
const WAITING = 'border border-packet-unsent bg-surface-lowest text-packet-unsent'

function senderCellClass(s: SenderSlot): string {
  if (s.state === 'acked') return 'bg-packet-ack text-white'
  if (s.state === 'inflight') {
    return s.attempts > 1 ? 'bg-packet-retransmit text-white' : 'bg-packet-data text-white'
  }
  return WAITING
}

function receiverCellClass(r: ReceiverSlot): string {
  switch (r.state) {
    case 'delivered':
      return 'bg-packet-ack text-white'
    case 'buffered':
      return 'border-2 border-dashed border-packet-data bg-surface-variant text-packet-data'
    case 'discarded':
      return 'bg-packet-lost text-white'
    default:
      return WAITING
  }
}

const RECEIVER_CAPTION: Record<ReceiverSlot['state'], string> = {
  none: '',
  delivered: 'delivered',
  buffered: 'buffer',
  discarded: 'binned',
}

const NARROW_CAPTION: Record<ReceiverSlot['state'], string> = {
  none: '',
  delivered: '✓',
  buffered: 'buf',
  discarded: 'bin',
}

interface TimerBarProps {
  slot: SenderSlot
  clock: number
  timeout: number
}

/** Error control made visible: the bar drains as the retransmission timer runs. */
function TimerBar({ slot, clock, timeout }: TimerBarProps) {
  const remaining = timerRemaining(slot, clock)
  if (remaining === null) return <div className="h-5" />
  const fraction = Math.min(1, remaining / timeout)
  const urgent = fraction < TIMER_URGENT
  return (
    <div className="flex h-5 flex-col items-center justify-center gap-0.5 px-1" title={`timer fires at t=${slot.timerExpiry}`}>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-outline-variant/60">
        <div className={`h-full ${urgent ? 'bg-packet-retransmit' : 'bg-primary'}`} style={{ width: `${fraction * 100}%` }} />
      </div>
      <span className={`font-mono text-[11px] leading-none ${urgent ? 'font-bold text-packet-retransmit' : 'text-on-surface-variant'}`}>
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

/** The sender cells, timers and window bracket, without a panel: Compare mode stacks two of these. */
export function SenderRow({ snap, clock, windowSize, timeout, compact = false }: StripProps & { compact?: boolean }) {
  const total = snap.sender.length
  return (
    <div className={`relative ${compact ? 'my-1' : 'mt-6 mb-1'}`}>
      <Bracket side="sender" from={snap.base} size={windowSize} total={total} label={compact ? undefined : `window N=${windowSize}`} />
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {snap.sender.map((s) => (
          <div key={s.seq} className="flex flex-col px-0.5">
            <Cell className={senderCellClass(s)} changeKey={`${s.state}:${s.attempts}`} compact={compact}>
              {s.seq}
            </Cell>
            <TimerBar slot={s} clock={clock} timeout={timeout} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function ReceiverRow({ snap, windowSize, compact = false }: Omit<StripProps, 'clock' | 'timeout'> & { compact?: boolean }) {
  const total = snap.receiver.length
  const isGBN = snap.protocol === 'GBN'
  return (
    <div className={`relative ${compact ? 'my-1' : 'mt-1 mb-6'}`}>
      <Bracket
        side="receiver"
        from={snap.rcvBase}
        size={isGBN ? 1 : windowSize}
        total={total}
        label={compact ? undefined : isGBN ? `expects ${snap.rcvBase}` : `rcv window N=${windowSize}`}
      />
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {snap.receiver.map((r) => (
          <div key={r.seq} className="@container flex flex-col px-0.5">
            <Cell className={receiverCellClass(r)} changeKey={r.state} compact={compact}>
              {r.seq}
            </Cell>
            <span className={`truncate text-center text-[11px] font-semibold text-on-surface-variant ${compact ? 'h-4 leading-4' : 'h-5 leading-5'}`}>
              {/* The full word is cut off on narrow cells, so those get a short form. */}
              <span className="hidden @min-[3.25rem]:inline">{RECEIVER_CAPTION[r.state]}</span>
              <span className="@min-[3.25rem]:hidden" aria-label={RECEIVER_CAPTION[r.state]}>{NARROW_CAPTION[r.state]}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
