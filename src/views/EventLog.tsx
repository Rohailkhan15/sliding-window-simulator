import { motion } from 'motion/react'
import type { EventTone, SimEvent } from '../engine/types'
import { Panel } from '../ui/Panel'

const CHIP: Record<EventTone, string> = {
  info: 'bg-slate-200 text-slate-800',
  good: 'bg-green-600 text-white',
  warn: 'bg-amber-400 text-slate-950',
  bad: 'bg-red-600 text-white',
}

const SHOWN = 150

/**
 * Ground truth, in words. Newest first, so nothing has to scroll to follow a
 * step; entries from the current tick are highlighted.
 */
export function EventLog({ events, tick, title = 'Event trace' }: { events: SimEvent[]; tick: number; title?: string }) {
  const rows = events.slice(-SHOWN).reverse()
  return (
    <Panel title={title} hint="Every protocol action, newest first." className="min-h-0 flex-1">
      <ol className="min-h-0 flex-1 overflow-y-auto pr-1 font-mono text-[13px] leading-snug">
        {rows.map((e) => (
          <motion.li
            key={e.id}
            // Only a newly logged row mounts, so only new rows slide in.
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className={`flex gap-2 border-b border-slate-100 py-1 ${e.time === tick ? 'bg-violet-50' : ''}`}
          >
            <span className="w-9 shrink-0 text-right text-slate-500 tabular-nums">{e.time}</span>
            <span className={`w-[5.5rem] shrink-0 rounded px-1 text-center text-[11px] font-bold leading-5 ${CHIP[e.tone]}`}>
              {e.label}
            </span>
            <span className="min-w-0 text-slate-800">{e.text}</span>
          </motion.li>
        ))}
      </ol>
    </Panel>
  )
}
