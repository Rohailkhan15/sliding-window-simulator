import type { SimConfig } from '../engine/types'
import { matchScenario, SCENARIOS, type Scenario } from '../sim/presets'
import { RailCard } from './Panel'

interface PresetsPanelProps {
  config: SimConfig
  onPick: (s: Scenario) => void
}

export function PresetsPanel({ config, onPick }: PresetsPanelProps) {
  const active = matchScenario(config)
  return (
    <RailCard title="Scenario" aside={!active && <span className="text-label-sm text-on-surface-variant">Custom</span>}>
      <ul className="flex flex-col gap-1.5">
        {SCENARIOS.map((s) => {
          const on = active?.id === s.id
          return (
            <li key={s.id}>
              <button
                onClick={() => onPick(s)}
                aria-pressed={on}
                className={`flex w-full flex-col gap-1 rounded px-3 text-left transition-colors duration-[120ms] ${
                  on ? 'bg-primary py-3 text-white' : 'bg-surface-container py-2 hover:bg-surface-high'
                }`}
              >
                <span className="text-label-lg">{s.label}</span>
                {/* What to watch for, shown only for the scenario on screen. */}
                {on && <span className="text-body-md text-white/90">{s.look}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </RailCard>
  )
}
