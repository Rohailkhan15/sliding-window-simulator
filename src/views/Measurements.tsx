import { motion } from 'motion/react'
import type { SimConfig, SimSnapshot } from '../engine/types'
import { efficiency, utilisation } from '../engine/types'
import { theoreticalUtilisation } from '../engine/analysis'

const pct = (x: number) => `${(x * 100).toFixed(1)}%`

/** A figure that just changed nudges, so the audience sees which counter moved. */
function Figure({ value }: { value: string }) {
  return (
    <motion.span key={value} initial={{ y: -4, opacity: 0.3 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.2 }} className="inline-block tabular-nums">
      {value}
    </motion.span>
  )
}

interface RowProps {
  label: string
  value: string
  /** Marks rows that count one of the colour-coded frame states. */
  dot?: string
  note?: string
}

function Row({ label, value, dot, note }: RowProps) {
  return (
    <div className="grid flex-1 grid-cols-[1fr_auto] content-center items-center gap-x-2 py-2">
      <dt className="flex items-center gap-2 text-body-md">
        {dot && <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />}
        {label}
      </dt>
      <dd className="font-mono text-mono-md">
        <Figure value={value} />
      </dd>
      {note && <dd className="col-span-2 text-[12px] leading-4 text-on-surface-variant">{note}</dd>}
    </div>
  )
}

export function Measurements({ snap, config }: { snap: SimSnapshot; config: SimConfig }) {
  const s = snap.stats
  const elapsed = s.finishTime ?? snap.time
  const eff = s.dataSent ? efficiency(s) : 0
  const theory = theoreticalUtilisation(config.windowSize, config.propagationDelay)

  return (
    <section aria-label="Measurements" className="card flex min-w-0 flex-col overflow-hidden lg:max-xl:order-1">
      {/* Efficiency is the figure that separates the protocols, so it alone sits on dark. */}
      <div className="flex flex-col gap-3 bg-primary-container p-4 text-white">
        <header className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h2 className="text-label-sm tracking-wider uppercase">Efficiency</h2>
          <span className="font-mono text-mono-sm tracking-tight">
            {s.delivered} delivered of {s.dataSent} sent
          </span>
        </header>
        <p className="font-display text-display-lg">
          <Figure value={s.dataSent ? pct(eff) : '–'} />
        </p>
        <div className="h-2.5 overflow-hidden rounded-full bg-primary" aria-hidden>
          <motion.div className="h-full rounded-full bg-inverse-primary" initial={false} animate={{ width: `${eff * 100}%` }} transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }} />
        </div>
        <p className="text-body-md">Packets delivered ÷ data frames sent.</p>
      </div>

      <dl className="flex flex-1 flex-col divide-y divide-outline-variant px-4 py-1">
        <Row label="Data frames sent" value={String(s.dataSent)} dot="bg-packet-data" />
        <Row label="Retransmissions" value={String(s.retransmissions)} dot="bg-packet-retransmit" />
        <Row label="Timeouts" value={String(s.timeouts)} />
        <Row label="Data lost" value={String(s.dataLost)} dot="bg-packet-lost" />
        <Row label="Good frames discarded" value={String(s.discarded)} />
        <Row label="Link utilisation" value={elapsed > 0 ? pct(utilisation(s, elapsed)) : '–'} note={`Ceiling N/(1+2a) = ${pct(theory)}`} />
      </dl>
    </section>
  )
}
