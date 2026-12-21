import { AnimatePresence, motion } from 'motion/react'
import type { SimConfig } from '../engine/types'
import { matchScenario, SCENARIOS, type Scenario } from '../sim/presets'
import { Panel } from './Panel'

interface PresetsPanelProps {
  config: SimConfig
  onPick: (s: Scenario) => void
}

export function PresetsPanel({ config, onPick }: PresetsPanelProps) {
  const active = matchScenario(config)
  return (
    <Panel title="Scenarios" hint="One click instead of slider-fiddling.">
      <div className="grid grid-cols-2 gap-1.5">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            onClick={() => onPick(s)}
            aria-pressed={active?.id === s.id}
            className={`rounded-md border px-1.5 py-0.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
              active?.id === s.id
                ? 'border-violet-700 bg-violet-700 text-white'
                : 'border-slate-300 bg-white text-slate-800 hover:border-violet-400 hover:bg-violet-50'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {/* Fixed height so the sidebar does not jump as notes of different lengths swap in. */}
      <div className="relative mt-2 h-[5.25rem] overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={active?.id ?? 'custom'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="rounded-md bg-violet-50 px-2 py-1 text-[12.5px] leading-snug text-slate-800 ring-1 ring-violet-200"
          >
            {active ? (
              <>
                <b className="text-violet-800">Look for: </b>
                {active.look}
              </>
            ) : (
              <span className="text-slate-600">Custom parameters.</span>
            )}
          </motion.p>
        </AnimatePresence>
      </div>
    </Panel>
  )
}
