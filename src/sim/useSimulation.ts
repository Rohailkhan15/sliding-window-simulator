import { useCallback, useEffect, useRef, useState } from 'react'
import { Simulation } from '../engine/engine'
import type { SimConfig, SimSnapshot } from '../engine/types'

/**
 * The single clock that drives one or more simulations.
 *
 * It takes an array of configs (not one) so that compare mode can later run
 * Go-Back-N and Selective Repeat in lockstep: same clock, same seed, one step
 * button. With one config it is just an ordinary player.
 *
 * The engine only knows whole ticks. We keep a floating-point `clock` on top so
 * motion can be interpolated between ticks; the invariant is always
 * `sim.time === Math.floor(clock)` (or the sim's finish time, if it stopped
 * earlier). Everything on screen must be derived from (snapshots, clock), so
 * pausing and stepping can never show a state the engine does not agree with.
 */

export const SPEED_OPTIONS = [0.5, 1, 2, 4, 8, 16] as const
export const DEFAULT_SPEED = 2

/** A long frame (tab in the background, breakpoint) must not fast-forward the run. */
const MAX_FRAME_SECONDS = 0.1

export interface SimulationController {
  snapshots: SimSnapshot[]
  /** Fractional tick time, for interpolating frames between engine ticks. */
  clock: number
  playing: boolean
  speed: number
  finished: boolean
  play: () => void
  pause: () => void
  togglePlay: () => void
  step: () => void
  runToEnd: () => void
  reset: () => void
  setSpeed: (ticksPerSecond: number) => void
}

function build(configs: SimConfig[]): Simulation[] {
  return configs.map((c) => new Simulation(c))
}

/** Advance one sim up to `target` ticks, guarding against the engine's MAX_TICKS stop. */
function advanceTo(sim: Simulation, target: number): boolean {
  let moved = false
  while (!sim.finished && sim.time < target) {
    const before = sim.time
    sim.step()
    if (sim.time === before) break // engine refused to advance (tick limit)
    moved = true
  }
  return moved
}

function latestTime(sims: Simulation[]): number {
  return Math.max(...sims.map((s) => s.time))
}

export function useSimulation(configs: SimConfig[]): SimulationController {
  // Configs arrive as fresh objects on every render; key on their content so
  // only a real parameter change restarts the run.
  const configKey = JSON.stringify(configs)

  const simsRef = useRef<Simulation[]>([])
  const clockRef = useRef(0)
  const playingRef = useRef(false)
  const speedRef = useRef(DEFAULT_SPEED)

  const [snapshots, setSnapshots] = useState<SimSnapshot[]>([])
  const [clock, setClock] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeedState] = useState(DEFAULT_SPEED)

  const publish = useCallback(() => {
    setSnapshots(simsRef.current.map((s) => s.snapshot()))
    setClock(clockRef.current)
  }, [])

  const setPlayingBoth = useCallback((value: boolean) => {
    playingRef.current = value
    setPlaying(value)
  }, [])

  // Any parameter change restarts cleanly. Play state is kept, so dragging a
  // slider during a running demo shows the new run immediately.
  useEffect(() => {
    simsRef.current = build(JSON.parse(configKey) as SimConfig[])
    clockRef.current = 0
    publish()
  }, [configKey, publish])

  // The animation loop only exists while playing; a paused simulation costs nothing.
  useEffect(() => {
    if (!playing) return
    let frameId = 0
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, MAX_FRAME_SECONDS)
      last = now
      const sims = simsRef.current

      clockRef.current += dt * speedRef.current
      let moved = false
      for (const sim of sims) moved = advanceTo(sim, Math.floor(clockRef.current)) || moved

      if (sims.every((s) => s.finished)) {
        // Park the clock on the final tick so the end state is exact, not mid-interpolation.
        clockRef.current = latestTime(sims)
        setPlayingBoth(false)
        publish()
        return
      }

      if (moved) setSnapshots(sims.map((s) => s.snapshot()))
      setClock(clockRef.current)
      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [playing, publish, setPlayingBoth])

  const finished = snapshots.length > 0 && snapshots.every((s) => s.finished)

  const play = useCallback(() => {
    if (simsRef.current.every((s) => s.finished)) return
    setPlayingBoth(true)
  }, [setPlayingBoth])

  const pause = useCallback(() => {
    // Snap back to the tick the engine is on, so a paused view never sits
    // between two engine states.
    clockRef.current = Math.floor(clockRef.current)
    setPlayingBoth(false)
    publish()
  }, [publish, setPlayingBoth])

  const togglePlay = useCallback(() => {
    if (playingRef.current) pause()
    else play()
  }, [pause, play])

  const step = useCallback(() => {
    // Step always leaves the player paused: one press, exactly one tick.
    setPlayingBoth(false)
    const sims = simsRef.current
    const target = Math.floor(clockRef.current) + 1
    for (const sim of sims) advanceTo(sim, target)
    clockRef.current = Math.min(target, latestTime(sims))
    publish()
  }, [publish, setPlayingBoth])

  const runToEnd = useCallback(() => {
    setPlayingBoth(false)
    const sims = simsRef.current
    for (const sim of sims) sim.runToCompletion()
    clockRef.current = latestTime(sims)
    publish()
  }, [publish, setPlayingBoth])

  const reset = useCallback(() => {
    setPlayingBoth(false)
    simsRef.current = build(JSON.parse(configKey) as SimConfig[])
    clockRef.current = 0
    publish()
  }, [configKey, publish, setPlayingBoth])

  const setSpeed = useCallback((ticksPerSecond: number) => {
    speedRef.current = ticksPerSecond
    setSpeedState(ticksPerSecond)
  }, [])

  return { snapshots, clock, playing, speed, finished, play, pause, togglePlay, step, runToEnd, reset, setSpeed }
}
