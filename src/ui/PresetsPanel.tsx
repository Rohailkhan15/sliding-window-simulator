import type { SimConfig } from '../engine/types'
import { matchScenario, SCENARIOS, type Scenario } from '../sim/presets'
import { RailCard } from './Panel'

interface PresetsPanelProps {
  config: SimConfig
  onPick: (s: Scenario) => void
}

/** What the scenario does to the link, in a few words, so the list reads without clicking. */
function gist(c: Scenario['config']): string {
  const data = Math.round(c.lossRate * 100)
  const ack = Math.round(c.ackLossRate * 100)
  const shape: string[] = []
  if (c.windowSize !== 4) shape.push(`N = ${c.windowSize}`)
  if (c.propagationDelay !== 4) shape.push(`delay ${c.propagationDelay}`)
  // Two shape facts already fill the line; the note under the chosen scenario covers the loss.
  if (shape.length === 2) return shape.join(', ')
  if (data && ack) return `${data}% data, ${ack}% ACK`
  const loss = data ? `${data}% ${shape.length ? '' : 'data '}loss` : ack ? `${ack}% ACK loss` : 'no loss'
  return [loss, ...shape].join(', ')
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
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="shrink-0 text-label-lg">{s.label}</span>
                  <span className={`text-right font-mono text-mono-sm tracking-tight ${on ? 'text-white/90' : 'text-on-surface-variant'}`}>{gist(s.config)}</span>
                </span>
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
