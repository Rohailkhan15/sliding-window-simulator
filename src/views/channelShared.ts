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
