import type { SimConfig } from '../engine/types'

type NumericKey = Exclude<keyof SimConfig, 'protocol'>

export interface NumericField {
  key: NumericKey
  label: string
  min: number
  max: number
  step: number
  /** Rates are stored 0..1 but read far better as percentages on a projector. */
  percent?: boolean
}

/** UI ranges from SPEC section 5.1, kept in one place so every control panel agrees. */
export const NUMERIC_FIELDS: NumericField[] = [
  { key: 'totalPackets', label: 'Packets', min: 4, max: 24, step: 1 },
  { key: 'windowSize', label: 'Window N', min: 1, max: 10, step: 1 },
  { key: 'lossRate', label: 'Data loss', min: 0, max: 0.6, step: 0.01, percent: true },
  { key: 'ackLossRate', label: 'ACK loss', min: 0, max: 0.6, step: 0.01, percent: true },
  { key: 'propagationDelay', label: 'Delay (ticks)', min: 1, max: 12, step: 1 },
  { key: 'timeout', label: 'Timeout (ticks)', min: 2, max: 40, step: 1 },
  { key: 'seed', label: 'Seed', min: 1, max: 60, step: 1 },
]

export function formatField(field: NumericField, value: number): string {
  return field.percent ? `${Math.round(value * 100)}%` : String(value)
}
