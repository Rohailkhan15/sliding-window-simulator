import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import type { EventTone, SimEvent } from '../engine/types'
import { RailCard } from '../ui/Panel'

const TONE: Record<EventTone, string> = {
  info: 'bg-packet-unsent',
  good: 'bg-packet-ack',
  warn: 'bg-packet-retransmit',
  bad: 'bg-packet-lost',
}

/** The badge wears the colour of the frame the event is about, so trace and channel speak one language. */
function badge(e: SimEvent): string {
  // The engine tones these by severity; on screen they are blue DATA, a blue-dashed
  // buffered cell, and green ACKs, whatever their tone.
  if (e.label === 'SEND' || e.label === 'BUFFER') return 'bg-packet-data'
  if (e.label.endsWith('ACK')) return 'bg-packet-ack'
  if (e.label === 'TIMEOUT') return 'bg-packet-retransmit'
  return TONE[e.tone]
}

const SHOWN = 150

interface EventLogProps {
  events: SimEvent[]
  tick: number
  /** Compare puts its GBN/SR switch here. */
  aside?: ReactNode
}

/** Ground truth, in words. Newest first, so nothing has to scroll to follow a step. */
export function EventLog({ events, tick, aside }: EventLogProps) {
  const rows = events.slice(-SHOWN).reverse()
  return (
    <RailCard title="Event trace" className="lg:max-xl:order-1" aside={aside ?? <span className="text-label-sm text-on-surface-variant">newest first</span>}>
      {/* The list is lifted out of flow: it scrolls inside the row's height and never stretches it. */}
      <div className="relative min-h-[18rem] flex-1">
      <ol tabIndex={0} aria-label="Event trace, newest first" className="absolute inset-0 flex flex-col gap-2 overflow-y-auto">
        {rows.length === 0 && <li className="text-body-md text-on-surface-variant">Press Play or Step one tick to start the run.</li>}
        {rows.map((e) => (
          <motion.li
            key={e.id}
            // Only a newly logged row mounts, so only new rows slide in.
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className={`flex shrink-0 items-start gap-2 rounded p-2 ${e.time === tick ? 'bg-surface-high' : 'bg-surface-container'}`}
          >
            <span className="w-5 shrink-0 pt-0.5 text-right font-mono text-mono-sm text-on-surface-variant">{e.time}</span>
            <span className={`shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-mono-sm font-bold text-white ${badge(e)}`}>{e.label}</span>
            <span className="min-w-0 text-body-md">{e.text}</span>
          </motion.li>
        ))}
      </ol>
      </div>
    </RailCard>
  )
}
