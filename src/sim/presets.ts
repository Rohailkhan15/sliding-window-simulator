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
    look: 'The run the demo script follows: packets 5 and 6 die early, and at tick 32 Go-Back-N resends its whole window.',
  },
  {
    id: 'clean',
    label: 'Clean link',
    config: { ...base, lossRate: 0, ackLossRate: 0 },
    look: 'Nothing is lost: both protocols send exactly 12 frames at 100% efficiency. Utilisation sits near N/(1+2a).',
  },
  {
    id: 'lossy',
    label: 'Lossy link',
    config: { ...base, lossRate: 0.25, ackLossRate: 0 },
    look: 'Same frames die for both. GBN throws away intact frames and resends whole windows (28 sent); SR resends only what was lost (17 sent).',
  },
  {
    id: 'stopwait',
    label: 'Stop & wait',
    config: { ...base, windowSize: 1, lossRate: 0.15, ackLossRate: 0 },
    look: 'With N = 1 the two protocols are identical. The link idles while every single ACK makes the round trip.',
  },
  {
    id: 'fat',
    label: 'Long fat link',
    config: { ...base, totalPackets: 16, windowSize: 8, propagationDelay: 8, timeout: 26, lossRate: 0.1, ackLossRate: 0 },
    look: 'Long delay, wide window: 8 frames in flight. One loss costs GBN the whole window (33 sent vs SR 19).',
  },
  {
    id: 'acks',
    label: 'ACKs dropping',
    config: { ...base, lossRate: 0, ackLossRate: 0.3 },
    look: 'Only ACKs die, and here GBN wins: a later cumulative ACK covers a lost one. SR must time out and resend (16 sent vs 12).',
  },
  {
    id: 'brutal',
    label: 'Brutal',
    config: { ...base, lossRate: 0.5, ackLossRate: 0.1 },
    look: 'Half of all data frames die. Both protocols struggle; watch the timers expire again and again.',
  },
]

export function matchScenario(config: SimConfig): Scenario | undefined {
  return SCENARIOS.find((s) =>
    (Object.keys(s.config) as (keyof Scenario['config'])[]).every((k) => s.config[k] === config[k]),
  )
}
