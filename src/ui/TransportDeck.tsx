import type { ReactNode } from 'react'
import { SPEED_OPTIONS, type SimulationController } from '../sim/useSimulation'
import { Icon } from './icons'

/**
 * The playback bar, docked to the bottom of the window so the presenter never
 * scrolls to find it. Each button shows its keyboard shortcut; the examiner
 * learns the shortcuts by watching.
 */

interface DeckKeyProps {
  label: string
  cap: string
  /** For aria: what to press, where the cap itself is a symbol. */
  shortcut?: string
  onClick: () => void
  disabled?: boolean
  primary?: boolean
  icon: ReactNode
}

function DeckKey({ label, cap, shortcut = cap, onClick, disabled, primary, icon }: DeckKeyProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-keyshortcuts={shortcut}
      className={`inline-flex items-center gap-2 rounded px-2.5 py-2 xl:px-3.5 text-label-lg whitespace-nowrap text-white transition-colors focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 ${
        primary ? 'bg-secondary enabled:hover:bg-primary-container' : 'bg-primary-container enabled:hover:bg-secondary'
      }`}
    >
      {icon}
      {label}
      <kbd className="rounded-sm bg-inverse-surface px-1.5 py-0.5 font-mono text-mono-sm">{cap}</kbd>
    </button>
  )
}

interface TransportDeckProps {
  sim: SimulationController
  tick: number
}

export function TransportDeck({ sim, tick }: TransportDeckProps) {
  const status = sim.finished ? 'Complete' : sim.playing ? 'Running' : 'Paused'
  return (
    <footer className="sticky bottom-0 z-30 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-primary bg-inverse-surface px-5 py-3 text-inverse-on-surface">
      <div className="flex flex-wrap items-center gap-2 xl:gap-2.5">
        <div className="flex flex-wrap items-center gap-2 xl:gap-2.5" role="group" aria-label="Playback">
          <DeckKey
            primary
            label={sim.playing ? 'Pause' : 'Play'}
            cap="Space"
            icon={<Icon name={sim.playing ? 'pause' : 'play'} size={20} />}
            onClick={sim.togglePlay}
            disabled={sim.finished}
          />
          <DeckKey label="Step one tick" cap="→" shortcut="ArrowRight" icon={<Icon name="step" size={20} />} onClick={sim.step} disabled={sim.finished} />
          <DeckKey label="Run to end" cap="E" icon={<Icon name="end" size={20} />} onClick={sim.runToEnd} disabled={sim.finished} />
          <DeckKey label="Reset" cap="R" icon={<Icon name="reset" size={20} />} onClick={sim.reset} />
        </div>

        <div role="radiogroup" aria-label="Playback speed, ticks per second" className="flex items-center gap-2 xl:pl-2">
          <span className="text-label-sm max-xl:hidden">Ticks / sec</span>
          <div className="inline-flex items-center gap-1 rounded bg-primary-container p-0.5">
            {SPEED_OPTIONS.map((s) => (
              <button
                key={s}
                role="radio"
                aria-checked={sim.speed === s}
                onClick={() => sim.setSpeed(s)}
                className={`min-w-7 rounded-sm px-1.5 xl:min-w-8 xl:px-2 py-1.5 font-mono text-mono-sm transition-colors focus-visible:outline-white ${
                  sim.speed === s ? 'bg-surface-lowest font-bold text-primary' : 'text-white hover:bg-secondary'
                }`}
              >
                {s === 0.5 ? '½' : s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* The readout: the one number every viva question starts from. */}
      <div className="ml-auto flex items-center gap-3" aria-live="polite">
        <span className="text-label-sm tracking-wider uppercase">
          {status}, tick
        </span>
        <span className="min-w-[2ch] text-right font-mono text-[32px] leading-8 font-bold tabular-nums">{tick}</span>
      </div>
    </footer>
  )
}
