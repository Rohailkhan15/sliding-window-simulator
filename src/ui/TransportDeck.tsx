import type { ReactNode } from 'react'
import { SPEED_OPTIONS, type SimulationController } from '../sim/useSimulation'

/**
 * The transport deck: the only dark surface on the page, so the presenter's
 * hands always know where to go. Each key shows its keyboard shortcut as a
 * keycap; the examiner learns the shortcuts by watching.
 */

function Keycap({ children }: { children: ReactNode }) {
  return (
    <kbd className="font-condensed ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-[3px] border border-white/25 px-1 text-[11px] leading-none font-semibold text-white/75">
      {children}
    </kbd>
  )
}

interface DeckKeyProps {
  label: string
  cap: string
  onClick: () => void
  disabled?: boolean
  primary?: boolean
  icon: ReactNode
}

function DeckKey({ label, cap, onClick, disabled, primary, icon }: DeckKeyProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-keyshortcuts={cap === '␣' ? 'Space' : cap}
      className={`inline-flex h-11 items-center gap-2 rounded-[5px] px-3.5 text-[15px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-35 ${
        primary ? 'bg-plate text-ink hover:bg-white' : 'bg-ink-2 text-white hover:bg-[#364351]'
      }`}
    >
      <span aria-hidden className="inline-flex w-4 justify-center">{icon}</span>
      {label}
      <Keycap>{cap}</Keycap>
    </button>
  )
}

const ICON = {
  play: (
    <svg viewBox="0 0 12 12" width={12} height={12}><path d="M2 1.2v9.6L10.5 6z" fill="currentColor" /></svg>
  ),
  pause: (
    <svg viewBox="0 0 12 12" width={12} height={12}><path d="M2 1h3v10H2zM7 1h3v10H7z" fill="currentColor" /></svg>
  ),
  step: (
    <svg viewBox="0 0 12 12" width={12} height={12}><path d="M1.5 1.5v9L7.5 6zM8.5 1.5h2v9h-2z" fill="currentColor" /></svg>
  ),
  end: (
    <svg viewBox="0 0 14 12" width={14} height={12}><path d="M1 1.5v9L6 6zM6.5 1.5v9l5-4.5zM11.5 1.5h2v9h-2z" fill="currentColor" /></svg>
  ),
  reset: (
    <svg viewBox="0 0 12 12" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M2.2 6.2a3.9 3.9 0 1 0 1.2-2.9" />
      <path d="M2 1.3v2.6h2.6" />
    </svg>
  ),
}

interface TransportDeckProps {
  sim: SimulationController
  tick: number
}

export function TransportDeck({ sim, tick }: TransportDeckProps) {
  const status = sim.finished ? 'Complete' : sim.playing ? 'Running' : 'Paused'
  return (
    <footer className="flex flex-wrap items-center gap-x-6 gap-y-2 bg-ink px-4 py-2.5 text-white">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Playback">
        <DeckKey
          primary
          label={sim.playing ? 'Pause' : 'Play'}
          cap="␣"
          icon={sim.playing ? ICON.pause : ICON.play}
          onClick={sim.togglePlay}
          disabled={sim.finished}
        />
        <DeckKey label="Step one tick" cap="→" icon={ICON.step} onClick={sim.step} disabled={sim.finished} />
        <DeckKey label="Run to end" cap="E" icon={ICON.end} onClick={sim.runToEnd} disabled={sim.finished} />
        <DeckKey label="Reset" cap="R" icon={ICON.reset} onClick={sim.reset} />
      </div>

      <div role="radiogroup" aria-label="Playback speed, ticks per second" className="flex items-center gap-3">
        <span className="text-sm text-white/70">Ticks per second</span>
        <div className="flex rounded-[5px] bg-ink-2 p-0.5">
          {SPEED_OPTIONS.map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={sim.speed === s}
              onClick={() => sim.setSpeed(s)}
              className={`h-9 min-w-10 rounded-[4px] px-2 text-[15px] font-semibold transition-colors focus-visible:outline-white ${
                sim.speed === s ? 'bg-plate text-ink' : 'text-white/80 hover:text-white'
              }`}
            >
              {s === 0.5 ? '½' : s}
            </button>
          ))}
        </div>
      </div>

      {/* The readout: the one number every viva question starts from. */}
      <div className="ml-auto flex items-center gap-4" aria-live="polite">
        <div className="text-right leading-tight">
          <div className="text-sm text-white/70">Tick</div>
          <div className={`text-sm font-semibold ${sim.finished ? 'text-green-300' : sim.playing ? 'text-white' : 'text-white/70'}`}>{status}</div>
        </div>
        <div className="font-expanded min-w-[4.5ch] text-right text-[40px] leading-none font-bold tabular-nums">{tick}</div>
      </div>
    </footer>
  )
}
