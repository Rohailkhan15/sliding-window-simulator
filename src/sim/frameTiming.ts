import type { Frame, SenderSlot, SimEvent } from '../engine/types'

/**
 * Pure helpers that place a frame in time. Every view calls these with the
 * current fractional clock, so all of them agree on where a frame is and none
 * of them keeps animation state of its own.
 */

/** The instant a lost frame is destroyed. Matches the engine's own test in step(). */
export function deathTime(f: Frame): number {
  return f.departTime + (f.arriveTime - f.departTime) * f.lossPoint
}

/** 0 at departure, 1 on arrival, clamped. */
export function progressAt(f: Frame, clock: number): number {
  const span = f.arriveTime - f.departTime
  if (span <= 0) return 1
  return Math.min(1, Math.max(0, (clock - f.departTime) / span))
}

/** How long a destroyed frame's wreckage stays on screen, in ticks. */
export const WRECK_TICKS = 1.5

export type FramePhase =
  | { kind: 'queued' }
  | { kind: 'flying'; progress: number }
  | { kind: 'wreck'; progress: number; age: number }
  | { kind: 'gone' }

export function phaseAt(f: Frame, clock: number): FramePhase {
  if (clock < f.departTime) return { kind: 'queued' }
  if (f.lost) {
    const death = deathTime(f)
    if (clock < death) return { kind: 'flying', progress: progressAt(f, clock) }
    const age = clock - death
    if (age < WRECK_TICKS) return { kind: 'wreck', progress: f.lossPoint, age }
    return { kind: 'gone' }
  }
  if (clock < f.arriveTime) return { kind: 'flying', progress: progressAt(f, clock) }
  return { kind: 'gone' }
}

/** Events logged on the tick the engine is currently showing. */
export function eventsAtTick(events: SimEvent[], tick: number): SimEvent[] {
  const out: SimEvent[] = []
  for (let i = events.length - 1; i >= 0 && events[i].time >= tick; i--) {
    if (events[i].time === tick) out.unshift(events[i])
  }
  return out
}

/**
 * Ticks left on a sender slot's retransmission timer at `clock`, or null if no
 * timer is armed. A timer can be armed for a frame still queued behind others
 * on the link; it holds full until that frame actually leaves.
 */
export function timerRemaining(slot: SenderSlot, clock: number): number | null {
  if (slot.timerExpiry === null || slot.timerStart === null) return null
  return Math.max(0, slot.timerExpiry - Math.max(clock, slot.timerStart))
}

/** Below this fraction of the timeout, timers are drawn amber: a retransmission is imminent. */
export const TIMER_URGENT = 0.25
