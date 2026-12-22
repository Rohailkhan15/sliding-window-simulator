import type { CSSProperties } from 'react'
import type { SimConfig } from '../engine/types'
import { NUMERIC_FIELDS, formatField, type NumericField } from '../sim/configFields'
import { RailCard } from './Panel'

type Key = Exclude<keyof SimConfig, 'protocol'>

interface ParamsPanelProps {
  config: SimConfig
  onChange: (key: Key, value: number) => void
  /** On the Analysis tab the charts sweep both loss rates themselves, so those faders are left out. */
  swept?: boolean
}

const LOSS: Key[] = ['lossRate', 'ackLossRate']
const TUNING: Key[] = ['propagationDelay', 'windowSize', 'timeout']
/** Properties of the run rather than of the link or protocol, set apart in small tiles. */
const RUN: Key[] = ['totalPackets', 'seed']

const BY_KEY = new Map(NUMERIC_FIELDS.map((f) => [f.key, f]))

interface FaderProps {
  field: NumericField
  value: number
  onChange: (v: number) => void
  tile?: boolean
}

function Fader({ field, value, onChange, tile = false }: FaderProps) {
  const fill = ((value - field.min) / (field.max - field.min)) * 100
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${tile ? 'rounded bg-surface-container p-2' : ''}`}>
      <span className="flex items-center justify-between gap-2">
        <span className={tile ? 'text-label-sm text-on-surface-variant' : 'text-label-lg'}>{field.label}</span>
        <span className={`font-mono text-mono-md ${tile ? '' : 'text-primary'}`}>{formatField(field, value)}</span>
      </span>
      <input
        type="range"
        className="fader"
        style={{ '--fill': `${fill}%` } as CSSProperties}
        min={field.min}
        max={field.max}
        step={field.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}

export function ParamsPanel({ config, onChange, swept = false }: ParamsPanelProps) {
  const faders = (keys: Key[], tile = false) =>
    keys.map((k) => {
      const f = BY_KEY.get(k)
      return f && <Fader key={k} field={f} value={config[k]} onChange={(v) => onChange(k, v)} tile={tile} />
    })
  return (
    <RailCard
      title="Parameters"
      note={swept ? 'The charts sweep the loss rates themselves; adjust everything else here.' : 'Any change restarts from tick 0.'}
    >
      <div className="flex flex-col gap-3">
        {!swept && faders(LOSS)}
        {faders(TUNING)}
        <div className="grid grid-cols-2 gap-3 border-t border-outline-variant pt-3">{faders(RUN, true)}</div>
      </div>
    </RailCard>
  )
}
