import { Simulation } from './engine'
import { efficiency, utilisation, type SimConfig } from './types'

export interface SweepPoint {
  lossRate: number
  gbnEfficiency: number
  srEfficiency: number
  gbnUtilisation: number
  srUtilisation: number
  gbnTime: number
  srTime: number
}

/**
 * Run both protocols head-less across a range of loss rates and average over
 * several seeds, so the resulting curve is smooth rather than one lucky run.
 *
 * This is the part of the project that ties the animation back to the
 * textbook: the measured efficiency should track N / (1 + 2a) for Go-Back-N
 * under low loss, and degrade far faster than Selective Repeat as loss climbs.
 */
export function sweepLossRate(base: SimConfig, steps = 11, seeds = 6): SweepPoint[] {
  const points: SweepPoint[] = []
  for (let i = 0; i < steps; i++) {
    const lossRate = (i / (steps - 1)) * 0.5
    let gbnEff = 0
    let srEff = 0
    let gbnUtil = 0
    let srUtil = 0
    let gbnTime = 0
    let srTime = 0
    for (let s = 0; s < seeds; s++) {
      const cfg: SimConfig = { ...base, lossRate, seed: base.seed + s * 101 }
      const gbn = new Simulation({ ...cfg, protocol: 'GBN' }).runToCompletion()
      const sr = new Simulation({ ...cfg, protocol: 'SR' }).runToCompletion()
      const gbnEnd = gbn.stats.finishTime ?? gbn.time
      const srEnd = sr.stats.finishTime ?? sr.time
      gbnEff += efficiency(gbn.stats)
      srEff += efficiency(sr.stats)
      gbnUtil += utilisation(gbn.stats, gbnEnd)
      srUtil += utilisation(sr.stats, srEnd)
      gbnTime += gbnEnd
      srTime += srEnd
    }
    points.push({
      lossRate,
      gbnEfficiency: gbnEff / seeds,
      srEfficiency: srEff / seeds,
      gbnUtilisation: gbnUtil / seeds,
      srUtilisation: srUtil / seeds,
      gbnTime: gbnTime / seeds,
      srTime: srTime / seeds,
    })
  }
  return points
}

/**
 * Theoretical sliding-window link utilisation, N / (1 + 2a), where a is the
 * propagation delay expressed in packet transmission times. Transmission time
 * is one tick in this model, so a is simply the propagation delay in ticks.
 */
export function theoreticalUtilisation(windowSize: number, propagationDelay: number): number {
  const a = propagationDelay
  return Math.min(1, windowSize / (1 + 2 * a))
}
