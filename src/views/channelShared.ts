import type { SimEvent, SimSnapshot } from '../engine/types'
import { eventsAtTick } from '../sim/frameTiming'

/**
 * Timeouts on this tick or the one before. Held for two ticks: when stepping,
 * a one-tick signal would vanish the moment the presenter presses → to show
 * its consequence.
 */
export function recentTimeouts(snap: SimSnapshot): SimEvent[] {
  return [...eventsAtTick(snap.events, snap.time - 1), ...eventsAtTick(snap.events, snap.time)].filter(
    (e) => e.label === 'TIMEOUT',
  )
}

/** DATA frames the sender has committed to but not yet clocked onto the link. */
export function queuedCount(snap: SimSnapshot, clock: number): number {
  return snap.frames.filter((f) => f.kind === 'DATA' && clock < f.departTime).length
}

/** Checked once per view; without it the 3D toggle is disabled and the 2D channel is used. */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'))
  } catch {
    return false
  }
}
