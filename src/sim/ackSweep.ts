import { Simulation } from '../engine/engine'
import { efficiency, type SimConfig } from '../engine/types'

export interface AckSweepPoint {
  ackLossRate: number
  gbnEfficiency: number
  srEfficiency: number
  gbnTime: number
  srTime: number
}

/**
 * The engine's sweepLossRate varies DATA loss only. This is its mirror for ACK
 * loss with no data loss, which is where the textbook verdict flips: a lost
 * cumulative ACK is repaired by the next one, a lost individual ACK is not.
 * Lives in the UI layer because the engine is frozen; it only drives the
 * public Simulation API.
 */
export function sweepAckLossRate(base: SimConfig, steps = 11, seeds = 6): AckSweepPoint[] {
  const points: AckSweepPoint[] = []
  for (let i = 0; i < steps; i++) {
    const ackLossRate = (i / (steps - 1)) * 0.5
    let gE = 0
    let sE = 0
    let gT = 0
    let sT = 0
    for (let s = 0; s < seeds; s++) {
      // Same seed spacing as sweepLossRate, so the two sweeps average the same channels.
      const cfg: SimConfig = { ...base, lossRate: 0, ackLossRate, seed: base.seed + s * 101 }
      const g = new Simulation({ ...cfg, protocol: 'GBN' }).runToCompletion()
      const r = new Simulation({ ...cfg, protocol: 'SR' }).runToCompletion()
      gE += efficiency(g.stats)
      sE += efficiency(r.stats)
      gT += g.stats.finishTime ?? g.time
      sT += r.stats.finishTime ?? r.time
    }
    points.push({ ackLossRate, gbnEfficiency: gE / seeds, srEfficiency: sE / seeds, gbnTime: gT / seeds, srTime: sT / seeds })
  }
  return points
}
