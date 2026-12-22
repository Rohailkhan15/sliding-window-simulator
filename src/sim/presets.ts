import { DEFAULT_CONFIG, type SimConfig } from '../engine/types'

export interface Scenario {
  id: string
  label: string
  /** Everything except the protocol: switching protocol must keep the scenario. */
  config: Omit<SimConfig, 'protocol'>
  /** What the audience should watch for. Shown under the buttons while the preset is active. */
  look: string
}

const base: Omit<SimConfig, 'protocol'> = {
  totalPackets: DEFAULT_CONFIG.totalPackets,
  windowSize: DEFAULT_CONFIG.windowSize,
  lossRate: DEFAULT_CONFIG.lossRate,
  ackLossRate: DEFAULT_CONFIG.ackLossRate,
  propagationDelay: DEFAULT_CONFIG.propagationDelay,
  timeout: DEFAULT_CONFIG.timeout,
  seed: DEFAULT_CONFIG.seed,
}

/**
 * One-click demos (SPEC section 6). Results quoted in `look` were measured
 * with these exact configs at seed 7, so the presenter can predict them.
 */
export const SCENARIOS: Scenario[] = [
  {
    id: 'default',
    label: 'Default',
    config: base,
    look: 'Packets 5 and 6 are lost. At tick 32 Go-Back-N resends its whole window.',
  },
  {
    id: 'clean',
    label: 'Clean link',
    config: { ...base, lossRate: 0, ackLossRate: 0 },
    look: 'No loss: both protocols send each packet once.',
  },
  {
    id: 'lossy',
    label: 'Lossy link',
    config: { ...base, lossRate: 0.25, ackLossRate: 0 },
    look: '25% data loss: Go-Back-N sends 28 frames, Selective Repeat 17.',
  },
  {
    id: 'stopwait',
    label: 'Stop & wait',
    config: { ...base, windowSize: 1, lossRate: 0.15, ackLossRate: 0 },
    look: 'Window of 1: both protocols behave the same.',
  },
  {
    id: 'fat',
    label: 'Long fat link',
    config: { ...base, totalPackets: 16, windowSize: 8, propagationDelay: 8, timeout: 26, lossRate: 0.1, ackLossRate: 0 },
    look: 'Long delay, window of 8: Go-Back-N sends 33 frames, Selective Repeat 19.',
  },
  {
    id: 'acks',
    label: 'ACKs dropping',
    config: { ...base, lossRate: 0, ackLossRate: 0.3 },
    look: 'Only ACKs are lost, and Go-Back-N wins: 12 frames against 16.',
  },
  {
    id: 'brutal',
    label: 'Brutal',
    config: { ...base, lossRate: 0.5, ackLossRate: 0.1 },
    look: 'Half of all data frames are lost.',
  },
]

export function matchScenario(config: SimConfig): Scenario | undefined {
  return SCENARIOS.find((s) =>
    (Object.keys(s.config) as (keyof Scenario['config'])[]).every((k) => s.config[k] === config[k]),
  )
}
