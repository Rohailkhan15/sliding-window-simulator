import { motion } from 'motion/react'
import type { SimConfig, SimSnapshot } from '../engine/types'
import { efficiency, utilisation } from '../engine/types'
import { theoreticalUtilisation } from '../engine/analysis'
import { Panel } from '../ui/Panel'

type Tone = 'plain' | 'good' | 'warn' | 'bad'

const TONE: Record<Tone, string> = {
  plain: 'text-slate-900',
  good: 'text-green-700',
  warn: 'text-amber-700',
  bad: 'text-red-700',
}

function Stat({ label, value, tone = 'plain', note }: { label: string; value: string; tone?: Tone; note?: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 ring-1 ring-slate-200">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</div>
      {/* Keyed on the value: a figure that just changed nudges, so the audience sees which counter moved. */}
      <motion.div
        key={value}
        initial={{ y: -5, opacity: 0.35 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.22 }}
        className={`font-mono text-xl font-bold tabular-nums ${TONE[tone]}`}
      >
        {value}
      </motion.div>
      {note && <div className="text-xs text-slate-500">{note}</div>}
    </div>
  )
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`

export function Measurements({ snap, config }: { snap: SimSnapshot; config: SimConfig }) {
  const s = snap.stats
  const elapsed = s.finishTime ?? snap.time
  const eff = efficiency(s)
  const theory = theoreticalUtilisation(config.windowSize, config.propagationDelay)

  return (
    <Panel title="Measurements" hint="Efficiency separates the protocols; utilisation is set by the window.">
      <div className="mb-2 rounded-lg bg-violet-50 px-3 py-2 ring-1 ring-violet-200">
        <div className="text-xs font-semibold uppercase tracking-wide text-violet-800">Efficiency = delivered ÷ frames sent</div>
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-4xl font-extrabold tabular-nums text-violet-900">{s.dataSent ? pct(eff) : '-'}</span>
          <span className="font-mono text-sm text-slate-700">{s.delivered} ÷ {s.dataSent}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Stat label="Delivered" value={`${s.delivered} / ${config.totalPackets}`} tone="good" />
        <Stat label="DATA frames sent" value={String(s.dataSent)} />
        <Stat label="Retransmissions" value={String(s.retransmissions)} tone={s.retransmissions ? 'warn' : 'plain'} />
        <Stat label="Timeouts" value={String(s.timeouts)} tone={s.timeouts ? 'warn' : 'plain'} />
        <Stat label="DATA lost" value={String(s.dataLost)} tone={s.dataLost ? 'bad' : 'plain'} />
        <Stat label="ACKs lost" value={`${s.acksLost} / ${s.acksSent}`} tone={s.acksLost ? 'bad' : 'plain'} />
        <Stat label="Discarded (intact)" value={String(s.discarded)} tone={s.discarded ? 'bad' : 'plain'} note={snap.protocol === 'SR' ? 'SR buffers instead' : 'GBN has no buffer'} />
        <Stat label="Completion" value={s.finishTime !== null ? `t = ${s.finishTime}` : 'running'} tone={s.finishTime !== null ? 'good' : 'plain'} />
        <Stat
          label="Link utilisation"
          value={elapsed > 0 ? pct(utilisation(s, elapsed)) : '-'}
          note={`theory N/(1+2a) = ${pct(theory)}`}
        />
        <Stat label="Elapsed" value={`${elapsed} ticks`} />
      </div>
    </Panel>
  )
}
