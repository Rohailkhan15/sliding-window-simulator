import { useMemo, useState } from 'react'
import type { SimConfig } from '../engine/types'
import { sweepLossRate, theoreticalUtilisation } from '../engine/analysis'
import { sweepAckLossRate } from '../sim/ackSweep'
import { Icon } from '../ui/icons'
import { LineChart, type Series } from '../ui/LineChart'
import { C } from '../ui/palette'

const pct = (v: number) => `${Math.round(v * 100)}%`
const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`
const ticks = (v: number) => `${Math.round(v)}`

function pair(gbn: number[], sr: number[]): Series[] {
  return [
    { id: 'gbn', label: 'Go-Back-N', short: 'GBN', color: C.gbn, dashed: true, marker: 'square', values: gbn },
    { id: 'sr', label: 'Selective Repeat', short: 'SR', color: C.sr, marker: 'circle', values: sr },
  ]
}

export function AnalysisView({ config }: { config: SimConfig }) {
  const [showTable, setShowTable] = useState(false)
  const { totalPackets, windowSize, propagationDelay, timeout, seed } = config

  // Rebuilt from the fields the sweeps use, so dragging a loss slider (which
  // the sweeps override anyway) does not rerun 264 simulations.
  const base = useMemo<SimConfig>(
    () => ({ protocol: 'GBN', totalPackets, windowSize, propagationDelay, timeout, seed, lossRate: 0, ackLossRate: 0 }),
    [totalPackets, windowSize, propagationDelay, timeout, seed],
  )
  const dataSweep = useMemo(() => sweepLossRate(base), [base])
  const ackSweep = useMemo(() => sweepAckLossRate(base), [base])

  const xs = dataSweep.map((p) => p.lossRate)
  const ackXs = ackSweep.map((p) => p.ackLossRate)
  const theory = theoreticalUtilisation(windowSize, propagationDelay)
  const at = (rate: number) => dataSweep.find((p) => Math.abs(p.lossRate - rate) < 1e-9)
  const p20 = at(0.2)

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* The finding first, as a headline: the charts below are the evidence for it. */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-primary bg-primary-container p-5 text-white">
        <div className="max-w-3xl flex-1 basis-[28rem]">
          {p20 && (
            <h2 className="font-display text-headline-lg text-balance">
              At 20% data loss Selective Repeat runs at {pct1(p20.srEfficiency)} efficiency and finishes by tick {ticks(p20.srTime)};{' '}
              {/* Non-breaking hyphens: the protocol name must never split across lines. */}
              Go‑Back‑N manages {pct1(p20.gbnEfficiency)} and needs until tick {ticks(p20.gbnTime)}.
            </h2>
          )}
          <p className="mt-1.5 text-body-md">
            Every point averages 6 complete runs (seeds {seed} to {seed + 505}) with N = {windowSize}, {totalPackets} packets, delay {propagationDelay} and
            timeout {timeout}. Change those on the left and the charts recompute.
          </p>
        </div>
        <button
          onClick={() => setShowTable((s) => !s)}
          aria-expanded={showTable}
          className="inline-flex shrink-0 items-center gap-2 rounded bg-surface-lowest px-4 py-2.5 text-label-lg text-primary transition-colors hover:bg-surface-low focus-visible:outline-white"
        >
          <Icon name="table" />
          {showTable ? 'Hide the numbers' : 'Show the numbers'}
        </button>
      </header>
        {showTable && (
          <div className="card overflow-x-auto p-4">
            <table className="w-full text-right font-mono text-mono-sm">
              <thead className="font-sans text-label-sm text-on-surface-variant">
                <tr>
                  <th className="py-1.5 text-left font-semibold">Data loss</th>
                  <th className="py-1.5 font-semibold">GBN eff.</th>
                  <th className="py-1.5 font-semibold">SR eff.</th>
                  <th className="py-1.5 font-semibold">GBN util.</th>
                  <th className="py-1.5 font-semibold">SR util.</th>
                  <th className="py-1.5 font-semibold">GBN ticks</th>
                  <th className="py-1.5 font-semibold">SR ticks</th>
                  <th className="py-1.5 font-semibold">ACK loss</th>
                  <th className="py-1.5 font-semibold">GBN eff.</th>
                  <th className="py-1.5 font-semibold">SR eff.</th>
                </tr>
              </thead>
              <tbody>
                {dataSweep.map((p, i) => (
                  <tr key={p.lossRate} className="border-t border-outline-variant">
                    <td className="py-1.5 text-left">{pct(p.lossRate)}</td>
                    <td>{pct1(p.gbnEfficiency)}</td>
                    <td>{pct1(p.srEfficiency)}</td>
                    <td>{pct1(p.gbnUtilisation)}</td>
                    <td>{pct1(p.srUtilisation)}</td>
                    <td>{ticks(p.gbnTime)}</td>
                    <td>{ticks(p.srTime)}</td>
                    <td className="border-l border-outline-variant">{pct(ackSweep[i].ackLossRate)}</td>
                    <td>{pct1(ackSweep[i].gbnEfficiency)}</td>
                    <td>{pct1(ackSweep[i].srEfficiency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      <div className="grid items-stretch gap-5 xl:grid-cols-2">
        <LineChart
          title="Efficiency vs data loss"
          takeaway="Both fall, but GBN falls faster: every loss costs it a whole window of resends."
          xs={xs}
          series={pair(dataSweep.map((p) => p.gbnEfficiency), dataSweep.map((p) => p.srEfficiency))}
          xFormat={pct}
          yFormat={pct}
          xLabel="Data loss rate"
          yLabel="Delivered ÷ frames sent"
          yMax={1}
        />
        <LineChart
          title="Completion time vs data loss"
          takeaway="SR's advantage in time grows with loss: GBN spends the link on frames the receiver discards."
          xs={xs}
          series={pair(dataSweep.map((p) => p.gbnTime), dataSweep.map((p) => p.srTime))}
          xFormat={pct}
          yFormat={ticks}
          xLabel="Data loss rate"
          yLabel="Ticks to deliver all"
        />
        <LineChart
          title="Link utilisation vs data loss"
          takeaway={`At 0% loss both sit just under the ceiling N/(1+2a) = ${pct1(theory)}; a short run loses a little to start-up and the tail. Busy is not useful: GBN stays busier while delivering less.`}
          xs={xs}
          series={pair(dataSweep.map((p) => p.gbnUtilisation), dataSweep.map((p) => p.srUtilisation))}
          xFormat={pct}
          yFormat={pct}
          xLabel="Data loss rate"
          yLabel="Fraction of time link busy"
          yMax={0.6}
          reference={{ y: theory, label: 'theory N/(1+2a)' }}
        />
        <LineChart
          title="Efficiency vs ACK loss (no data loss)"
          takeaway="Here GBN wins: a later cumulative ACK covers a lost one. SR's ACKs are individual, so each lost ACK means a timeout and a resend."
          xs={ackXs}
          series={pair(ackSweep.map((p) => p.gbnEfficiency), ackSweep.map((p) => p.srEfficiency))}
          xFormat={pct}
          yFormat={pct}
          xLabel="ACK loss rate"
          yLabel="Delivered ÷ frames sent"
          yMax={1}
        />
      </div>
    </div>
  )
}
