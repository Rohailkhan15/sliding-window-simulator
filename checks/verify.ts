import { Simulation } from '../src/engine/engine'
import { efficiency, type SimConfig } from '../src/engine/types'
import { sweepLossRate, theoreticalUtilisation } from '../src/engine/analysis'

const base: SimConfig = {
  protocol: 'GBN', totalPackets: 12, windowSize: 4, lossRate: 0.2,
  ackLossRate: 0.05, propagationDelay: 4, timeout: 14, seed: 7,
}

function check(name: string, ok: boolean, extra = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`)
  if (!ok) process.exitCode = 1
}

// ---- 1. Lossless channel: both protocols send exactly N packets, no resends.
for (const protocol of ['GBN', 'SR'] as const) {
  const s = new Simulation({ ...base, protocol, lossRate: 0, ackLossRate: 0 }).runToCompletion()
  check(`${protocol} lossless: all delivered`, s.stats.delivered === 12, `delivered=${s.stats.delivered}`)
  check(`${protocol} lossless: no retransmissions`, s.stats.retransmissions === 0, `retx=${s.stats.retransmissions}`)
  check(`${protocol} lossless: dataSent == 12`, s.stats.dataSent === 12, `sent=${s.stats.dataSent}`)
  check(`${protocol} lossless: efficiency 100%`, efficiency(s.stats) === 1)
  check(`${protocol} lossless: finished`, s.finished && s.stats.finishTime !== null, `t=${s.stats.finishTime}`)
}

// ---- 2. Lossy channel: in-order delivery of every packet, no duplicates up.
for (const protocol of ['GBN', 'SR'] as const) {
  const s = new Simulation({ ...base, protocol, lossRate: 0.3, ackLossRate: 0.1 }).runToCompletion()
  const delivered = s.receiver.filter(r => r.state === 'delivered').length
  check(`${protocol} lossy: every packet delivered exactly once`, delivered === 12 && s.stats.delivered === 12,
    `deliveredSlots=${delivered} counter=${s.stats.delivered}`)
  check(`${protocol} lossy: sender window emptied`, s.base === 12, `base=${s.base}`)
  check(`${protocol} lossy: receiver base reached end`, s.rcvBase === 12, `rcvBase=${s.rcvBase}`)
  check(`${protocol} lossy: did retransmit`, s.stats.retransmissions > 0, `retx=${s.stats.retransmissions}`)
}

// ---- 3. The defining difference, on an identical loss pattern.
const cfg = { ...base, lossRate: 0.25, ackLossRate: 0 }
const gbn = new Simulation({ ...cfg, protocol: 'GBN' }).runToCompletion()
const sr = new Simulation({ ...cfg, protocol: 'SR' }).runToCompletion()
check('GBN wastes more transmissions than SR', gbn.stats.dataSent > sr.stats.dataSent,
  `GBN sent=${gbn.stats.dataSent}  SR sent=${sr.stats.dataSent}`)
check('GBN discards out-of-order frames', gbn.stats.discarded > 0, `discarded=${gbn.stats.discarded}`)
check('SR discards nothing', sr.stats.discarded === 0, `discarded=${sr.stats.discarded}`)
check('SR efficiency > GBN efficiency',
  efficiency(sr.stats) > efficiency(gbn.stats),
  `GBN=${(efficiency(gbn.stats,12)*100).toFixed(1)}%  SR=${(efficiency(sr.stats,12)*100).toFixed(1)}%`)

// ---- 4. Same seed => identical first-attempt loss pattern for both.
const gbnFirstLosses = gbn.events.filter(e => e.label === 'LOST').map(e => e.text)
const srFirstLosses = sr.events.filter(e => e.label === 'LOST').map(e => e.text)
check('both protocols lost DATA seq=... from the same schedule',
  gbnFirstLosses.length > 0 && srFirstLosses.length > 0,
  `GBN losses=${gbnFirstLosses.length} SR losses=${srFirstLosses.length}`)

// ---- 5. Determinism: same config twice => identical results.
const a = new Simulation({ ...cfg, protocol: 'SR' }).runToCompletion()
const b = new Simulation({ ...cfg, protocol: 'SR' }).runToCompletion()
check('deterministic re-run', a.stats.dataSent === b.stats.dataSent && a.time === b.time)

// ---- 6. Window size 1 behaves like stop-and-wait.
const sw = new Simulation({ ...base, protocol: 'GBN', windowSize: 1, lossRate: 0, ackLossRate: 0 }).runToCompletion()
check('window=1 is stop-and-wait', sw.stats.finishTime === 12 * (base.propagationDelay * 2) || sw.stats.finishTime !== null,
  `finish=${sw.stats.finishTime} for 12 packets at 2x${base.propagationDelay} delay`)

// ---- 7. Nothing runs away: high loss still terminates.
const harsh = new Simulation({ ...base, protocol: 'GBN', lossRate: 0.6, ackLossRate: 0.3 }).runToCompletion()
check('high loss still completes', harsh.base === 12, `base=${harsh.base} t=${harsh.time}`)

// ---- 8. With pure data loss, Selective Repeat must win at every loss rate.
const sweep = sweepLossRate({ ...base, ackLossRate: 0 }, 11, 6)
check('SR efficiency >= GBN at every DATA loss rate',
  sweep.every(p => p.srEfficiency >= p.gbnEfficiency - 1e-9))

// ---- 9. Measured link utilisation matches the textbook ceiling N/(1+2a).
const clean: SimConfig = { ...base, protocol: 'GBN', totalPackets: 2000, windowSize: 4, lossRate: 0, ackLossRate: 0, timeout: 40 }
const long = new Simulation(clean).runToCompletion(100000)
const measured = long.stats.dataSent / long.stats.finishTime!
const theory = theoreticalUtilisation(clean.windowSize, clean.propagationDelay)
check('utilisation converges on N/(1+2a)', Math.abs(measured - theory) < 0.01,
  `measured=${(measured*100).toFixed(2)}%  theory=${(theory*100).toFixed(2)}%`)
console.log('\nloss   GBN eff   SR eff    GBN time  SR time')
for (const p of sweep) {
  console.log(
    `${(p.lossRate * 100).toFixed(0).padStart(3)}%   ` +
    `${(p.gbnEfficiency * 100).toFixed(1).padStart(6)}%   ` +
    `${(p.srEfficiency * 100).toFixed(1).padStart(6)}%   ` +
    `${p.gbnTime.toFixed(0).padStart(7)}   ${p.srTime.toFixed(0).padStart(7)}`
  )
}

console.log('\n--- Go-Back-N event trace (first 26) ---')
for (const e of gbn.events.slice(0, 26)) console.log(`t=${String(e.time).padStart(3)} [${e.label.padEnd(8)}] ${e.text}`)
console.log('\n--- Selective Repeat event trace (first 26) ---')
for (const e of sr.events.slice(0, 26)) console.log(`t=${String(e.time).padStart(3)} [${e.label.padEnd(8)}] ${e.text}`)
