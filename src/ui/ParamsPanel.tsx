import type { SimConfig } from '../engine/types'
import { NUMERIC_FIELDS, formatField } from '../sim/configFields'
import { Panel } from './Panel'

interface ParamsPanelProps {
  config: SimConfig
  onChange: (key: Exclude<keyof SimConfig, 'protocol'>, value: number) => void
  /** On the Analysis tab the loss rates are swept, so their sliders do nothing there. */
  lossNote?: boolean
}

export function ParamsPanel({ config, onChange, lossNote = false }: ParamsPanelProps) {
  return (
    <Panel title="Parameters" hint={lossNote ? 'The charts sweep both loss rates, so those two sliders are ignored here.' : 'Any change restarts the run.'}>
      <div className="flex flex-col gap-1">
        {NUMERIC_FIELDS.map((f) => (
          <label key={f.key} className="flex flex-col gap-0.5">
            <span className="flex justify-between text-sm">
              <span className="font-medium text-slate-700">{f.label}</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{formatField(f, config[f.key])}</span>
            </span>
            <input
              type="range"
              className="accent-violet-700"
              min={f.min}
              max={f.max}
              step={f.step}
              value={config[f.key]}
              onChange={(e) => onChange(f.key, Number(e.target.value))}
            />
          </label>
        ))}
      </div>
    </Panel>
  )
}
