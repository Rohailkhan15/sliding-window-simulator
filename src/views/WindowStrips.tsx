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
  label: string
}

function Bracket({ from, size, total, label }: BracketProps) {
  const start = Math.min(from, total)
  const end = Math.min(from + size, total)
  if (end <= start) return null
  // A slightly under-damped spring: the small overshoot is what makes the eye
  // register "the window just slid". It always settles on the engine's value,
  // so a paused frame still shows the exact window.
  return (
    <motion.div
      className="pointer-events-none absolute -top-1 -bottom-1 rounded-[6px] border-[2.5px] border-ink"
      initial={false}
      animate={{ left: `${(start / total) * 100}%`, width: `${((end - start) / total) * 100}%` }}
      transition={{ type: 'spring', stiffness: 260, damping: 19, mass: 0.9 }}
    >
      <span className="font-condensed absolute -top-[11px] left-1.5 rounded-[3px] bg-ink px-1.5 text-[12px] leading-[18px] font-semibold whitespace-nowrap text-white">
        {label}
      </span>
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
      className={`flex items-center justify-center rounded-[4px] border-2 font-semibold tabular-nums ${compact ? 'h-8 text-base' : 'h-11 text-lg'} ${className}`}
    >
      {children}
    </motion.div>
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
  delivered: 'delivered',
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
  const remaining = timerRemaining(slot, clock)
  if (remaining === null) return <div className="h-5" />
  const fraction = Math.min(1, remaining / timeout)
  const urgent = fraction < TIMER_URGENT
  return (
    <div className="flex h-5 flex-col items-center justify-center gap-0.5 px-1" title={`timer fires at t=${slot.timerExpiry}`}>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-hair-soft">
        <div className={`h-full ${urgent ? 'bg-amber-500' : 'bg-ink-2'}`} style={{ width: `${fraction * 100}%` }} />
      </div>
      <span className={`text-[11px] leading-none tabular-nums ${urgent ? 'font-bold text-amber-700' : 'text-graphite'}`}>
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
    <div className="relative mt-3">
      <div className="grid" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {snap.sender.map((s) => (
          <div key={s.seq} className="flex flex-col px-0.5">
            <Cell className={senderCellClass(s)} changeKey={`${s.state}:${s.attempts}`} compact={compact}>
              {s.seq}
            </Cell>
            <TimerBar slot={s} clock={clock} timeout={timeout} />
          </div>
        ))}
      </div>
      <Bracket from={snap.base} size={windowSize} total={total} label={`window N=${windowSize}`} />
    </div>
  )
}

export function ReceiverRow({ snap, windowSize, compact = false }: Omit<StripProps, 'clock' | 'timeout'> & { compact?: boolean }) {
  const total = snap.receiver.length
  const isGBN = snap.protocol === 'GBN'
  return (
    <div className="relative mt-3">
      <div className="grid" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {snap.receiver.map((r) => (
          <div key={r.seq} className="flex flex-col px-0.5">
            <Cell className={receiverCellClass(r)} changeKey={r.state} compact={compact}>
              {r.seq}
            </Cell>
            <span className={`font-condensed truncate text-center text-[11px] font-semibold text-graphite ${compact ? 'h-4 leading-4' : 'h-5 leading-5'}`}>{RECEIVER_CAPTION[r.state]}</span>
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
  )
}
