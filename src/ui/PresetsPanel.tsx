import { AnimatePresence, motion } from 'motion/react'
import type { SimConfig } from '../engine/types'
import { matchScenario, SCENARIOS, type Scenario } from '../sim/presets'
import { RailSection } from './Panel'

interface PresetsPanelProps {
  config: SimConfig
  onPick: (s: Scenario) => void
}

/** What the scenario does to the link, in a few words, so the list reads without clicking. */
function gist(c: Scenario['config']): string {
  const parts: string[] = []
  if (c.lossRate === 0 && c.ackLossRate === 0) parts.push('no loss')
  else {
    if (c.lossRate > 0) parts.push(`${Math.round(c.lossRate * 100)}% data loss`)
    if (c.ackLossRate > 0) parts.push(`${Math.round(c.ackLossRate * 100)}% ACK loss`)
  }
  if (c.windowSize !== 4) parts.push(`N = ${c.windowSize}`)
  if (c.propagationDelay !== 4) parts.push(`delay ${c.propagationDelay}`)
  return parts.join(', ')
}

export function PresetsPanel({ config, onPick }: PresetsPanelProps) {
  const active = matchScenario(config)
  return (
    <RailSection title="Scenario" aside={!active && <span className="text-[13px] text-graphite">Custom</span>}>
      <ul className="flex flex-col">
        {SCENARIOS.map((s) => {
          const on = active?.id === s.id
          return (
            <li key={s.id}>
              <button
                onClick={() => onPick(s)}
                aria-pressed={on}
                className={`group flex w-full items-baseline justify-between gap-2 rounded-[4px] px-2 py-1 text-left transition-colors ${
                  on ? 'bg-ink text-white' : 'text-ink hover:bg-plate'
                }`}
              >
                <span className="text-[15px] font-semibold whitespace-nowrap">{s.label}</span>
                <span className={`font-condensed truncate text-[13px] ${on ? 'text-white/70' : 'text-graphite'}`}>{gist(s.config)}</span>
              </button>
              {/* The note opens under the chosen scenario: it answers the click, and says what to watch for. */}
              <AnimatePresence initial={false}>
                {on && (
                  <motion.p
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <span className="mt-1 mb-1.5 block border-l-2 border-ink pl-2.5 text-[13.5px] leading-snug text-ink-2">{s.look}</span>
                  </motion.p>
                )}
              </AnimatePresence>
            </li>
          )
        })}
      </ul>
    </RailSection>
  )
}
