import type { CSSProperties } from 'react'
import type { SimConfig } from '../engine/types'
import { NUMERIC_FIELDS, formatField, type NumericField } from '../sim/configFields'
import { RailSection } from './Panel'

type Key = Exclude<keyof SimConfig, 'protocol'>

interface ParamsPanelProps {
  config: SimConfig
  onChange: (key: Key, value: number) => void
  /** On the Analysis tab the loss rates are swept, so their faders do nothing there. */
  lossNote?: boolean
}

/** Grouped by what each knob belongs to: the link, the protocol, or the run itself. */
const GROUPS: { title: string; keys: Key[] }[] = [
  { title: 'Link', keys: ['lossRate', 'ackLossRate', 'propagationDelay'] },
  { title: 'Protocol', keys: ['windowSize', 'timeout'] },
  { title: 'Run', keys: ['totalPackets', 'seed'] },
]

const BY_KEY = new Map(NUMERIC_FIELDS.map((f) => [f.key, f]))

function Fader({ field, value, onChange, idle }: { field: NumericField; value: number; onChange: (v: number) => void; idle: boolean }) {
  const fill = ((value - field.min) / (field.max - field.min)) * 100
  return (
    <label className={`grid grid-cols-[1fr_auto] items-center gap-x-3 ${idle ? 'opacity-45' : ''}`}>
      <span className="text-[14px] text-ink-2">{field.label}</span>
      <span className="text-[15px] font-semibold text-ink tabular-nums">{formatField(field, value)}</span>
      <input
        type="range"
        className="fader col-span-2"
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

export function ParamsPanel({ config, onChange, lossNote = false }: ParamsPanelProps) {
  return (
    <RailSection
      title="Parameters"
      note={lossNote ? 'The charts sweep both loss rates themselves, so those two faders are set aside here.' : 'Any change restarts the run from tick 0.'}
    >
      <div className="flex flex-col gap-3">
        {GROUPS.map((g) => (
          <fieldset key={g.title} className="flex flex-col gap-1">
            <legend className="font-condensed mb-0.5 text-[13px] font-semibold text-graphite">{g.title}</legend>
            {g.keys.map((k) => {
              const f = BY_KEY.get(k)
              if (!f) return null
              return (
                <Fader
                  key={k}
                  field={f}
                  value={config[k]}
                  onChange={(v) => onChange(k, v)}
                  idle={lossNote && (k === 'lossRate' || k === 'ackLossRate')}
                />
              )
            })}
          </fieldset>
        ))}
      </div>
    </RailSection>
  )
}
