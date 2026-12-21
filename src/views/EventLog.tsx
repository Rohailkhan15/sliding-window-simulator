import { motion } from 'motion/react'
import type { EventTone, SimEvent } from '../engine/types'
import { C } from '../ui/palette'
import { RailSection } from '../ui/Panel'

/** The tone already maps onto the frame colours, so the trace speaks the same language as the apparatus. */
const TONE: Record<EventTone, string> = {
  info: C.pending,
  good: C.ack,
  warn: C.retx,
  bad: C.lost,
}

const SHOWN = 150

/**
 * Ground truth, in words: a protocol-analyser log. Newest first, so nothing
 * has to scroll to follow a step; this tick's entries sit on a tinted band.
 */
export function EventLog({ events, tick, title = 'Event trace', className = '' }: { events: SimEvent[]; tick: number; title?: string; className?: string }) {
  const rows = events.slice(-SHOWN).reverse()
  return (
    <RailSection title={title} aside={<span className="text-[13px] text-graphite">newest first</span>} className={`flex-1 ${className}`}>
      <ol className="min-h-0 flex-1 overflow-y-auto rounded-[4px] border border-hair bg-plate font-mono text-[12.5px] leading-snug">
        {rows.length === 0 && <li className="px-3 py-2 font-sans text-[13.5px] text-graphite">Press Play or Step to start the run.</li>}
        {rows.map((e) => (
          <motion.li
            key={e.id}
            // Only a newly logged row mounts, so only new rows slide in.
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.18 }}
            className={`grid grid-cols-[2.2rem_4.9rem_1fr] gap-x-2 border-b border-hair-soft px-2 py-[5px] last:border-b-0 ${e.time === tick ? 'bg-well' : ''}`}
          >
            <span className="text-right text-graphite tabular-nums">{e.time}</span>
            <span className="flex items-start gap-1.5 font-semibold text-ink">
              <span className="mt-[5px] h-2 w-2 shrink-0 rounded-[2px]" style={{ background: TONE[e.tone] }} />
              {e.label}
            </span>
            <span className="min-w-0 text-ink-2">{e.text}</span>
          </motion.li>
        ))}
      </ol>
    </RailSection>
  )
}
