import { motion } from 'motion/react'
import type { SimConfig, SimSnapshot } from '../engine/types'
import { efficiency, utilisation } from '../engine/types'
import { theoreticalUtilisation } from '../engine/analysis'
import { C } from '../ui/palette'
import { RailSection } from '../ui/Panel'

const pct = (x: number) => `${(x * 100).toFixed(1)}%`

/** A figure that just changed nudges, so the audience sees which counter moved. */
function Figure({ value, className = '' }: { value: string; className?: string }) {
  return (
    <motion.span key={value} initial={{ y: -4, opacity: 0.3 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.2 }} className={`inline-block tabular-nums ${className}`}>
      {value}
    </motion.span>
  )
}

interface RowProps {
  label: string
  value: string
  /** A meaning colour marks the row only when the thing it counts has happened. */
  mark?: string
  note?: string
}

function Row({ label, value, mark, note }: RowProps) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 border-b border-hair-soft py-[5px] last:border-b-0">
      <dt className="flex items-center gap-2 text-[14px] text-ink-2">
        <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: mark ?? 'transparent' }} />
        {label}
      </dt>
      <dd className="text-right text-[16px] font-semibold text-ink">
        <Figure value={value} />
      </dd>
      {note && <dd className="col-span-2 pl-4 text-[12.5px] text-graphite">{note}</dd>}
    </div>
  )
}

export function Measurements({ snap, config }: { snap: SimSnapshot; config: SimConfig }) {
  const s = snap.stats
  const elapsed = s.finishTime ?? snap.time
  const eff = efficiency(s)
  const theory = theoreticalUtilisation(config.windowSize, config.propagationDelay)
  const util = elapsed > 0 ? utilisation(s, elapsed) : 0

  return (
    <RailSection title="Measurements">
      {/* Efficiency is the figure that separates the protocols, so it is the one set large. */}
      <div className="mb-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[14px] text-ink-2">Efficiency</span>
          <span className="text-[13px] text-graphite tabular-nums">
            {s.delivered} delivered of {s.dataSent} sent
          </span>
        </div>
        <div className="font-expanded text-[46px] leading-[1.05] font-bold text-ink">
          <Figure value={s.dataSent ? pct(eff) : '–'} />
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-hair-soft" aria-hidden>
          <motion.div className="h-full rounded-full bg-ink" initial={false} animate={{ width: `${(s.dataSent ? eff : 0) * 100}%` }} transition={{ type: 'spring', stiffness: 200, damping: 30 }} />
        </div>
        <p className="mt-1 text-[12.5px] text-graphite">Useful packets delivered, divided by every DATA frame sent.</p>
      </div>

      <dl>
        <Row label="Delivered" value={`${s.delivered} of ${config.totalPackets}`} mark={s.delivered ? C.ack : undefined} />
        <Row label="DATA frames sent" value={String(s.dataSent)} mark={s.dataSent ? C.data : undefined} />
        <Row label="Retransmissions" value={String(s.retransmissions)} mark={s.retransmissions ? C.retx : undefined} />
        <Row label="Timeouts" value={String(s.timeouts)} mark={s.timeouts ? C.retx : undefined} />
        <Row label="DATA lost" value={String(s.dataLost)} mark={s.dataLost ? C.lost : undefined} />
        <Row label="ACKs lost" value={`${s.acksLost} of ${s.acksSent}`} mark={s.acksLost ? C.lost : undefined} />
        <Row
          label="Intact frames discarded"
          value={String(s.discarded)}
          mark={s.discarded ? C.lost : undefined}
          note={snap.protocol === 'SR' ? 'Selective Repeat buffers them instead.' : 'Go-Back-N has no receive buffer.'}
        />
        <Row label="Link utilisation" value={elapsed > 0 ? pct(util) : '–'} note={`Ceiling N/(1+2a) = ${pct(theory)}`} />
        <Row label={s.finishTime !== null ? 'Finished at tick' : 'Elapsed ticks'} value={String(elapsed)} mark={s.finishTime !== null ? C.ack : undefined} />
      </dl>
    </RailSection>
  )
}
