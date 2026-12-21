import { Billboard } from '@react-three/drei'
import { MeshBasicMaterial, RingGeometry } from 'three'
import type { Frame, SimSnapshot } from '../../engine/types'
import { phaseAt, timerRemaining, TIMER_URGENT } from '../../sim/frameTiming'
import { C } from '../../ui/palette'
import { Label } from './Label'
import { laneX, laneY, NODE_X } from './scene'

/**
 * Error control, made physical: every armed retransmission timer is a ring
 * that drains as it runs.
 *
 * The ring rides on its packet while that packet is in flight. Once the packet
 * has arrived (or died) the timer is still running, so the ring parks on the
 * sender's front face: that is exactly the "waiting for an ACK" the sender is
 * doing.
 */

const STEPS = 64
const arcCache: RingGeometry[] = []

/** Draining arcs are quantised so their geometry is built once and shared. */
function arc(fraction: number, inner: number, outer: number): RingGeometry {
  const k = Math.max(0, Math.min(STEPS, Math.round(fraction * STEPS)))
  const key = k + (inner === RIDE_INNER ? 0 : STEPS + 1)
  let g = arcCache[key]
  if (!g) {
    // Starts at 12 o'clock, so the arc shrinks back towards the top as time runs out.
    g = new RingGeometry(inner, outer, 48, 1, Math.PI / 2, (k / STEPS) * Math.PI * 2)
    arcCache[key] = g
  }
  return g
}

const RIDE_INNER = 0.66
const RIDE_OUTER = 0.78
const PARK_INNER = 0.2
const PARK_OUTER = 0.29

const trackRide = new RingGeometry(RIDE_INNER, RIDE_OUTER, 48)
const trackPark = new RingGeometry(PARK_INNER, PARK_OUTER, 32)
// Drawn over geometry: a ring half-hidden inside its own packet would be unreadable.
const ringMat = (color: string, opacity = 1) =>
  new MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false })
const mats = { normal: ringMat(C.ink), urgent: ringMat(C.retx), track: ringMat('#94a3b8', 0.45), parkBg: ringMat('#ffffff', 0.9) }

interface RingProps {
  fraction: number
  position: [number, number, number]
  parked?: boolean
  seq: number
}

function TimerRing({ fraction, position, parked = false, seq }: RingProps) {
  const inner = parked ? PARK_INNER : RIDE_INNER
  const outer = parked ? PARK_OUTER : RIDE_OUTER
  const material = fraction < TIMER_URGENT ? mats.urgent : mats.normal
  return (
    <Billboard position={position}>
      {parked && <mesh renderOrder={4} material={mats.parkBg}><circleGeometry args={[outer + 0.04, 32]} /></mesh>}
      <mesh renderOrder={5} geometry={parked ? trackPark : trackRide} material={mats.track} />
      <mesh renderOrder={6} geometry={arc(fraction, inner, outer)} material={material} />
      {parked && <Label text={String(seq)} height={0.24} color={C.ink} />}
    </Billboard>
  )
}

const PARK_COLS = 3
const PARK_GAP = 0.66

export function TimerRings({ snap, clock, timeout }: { snap: SimSnapshot; clock: number; timeout: number }) {
  // The packet currently carrying each sequence number's latest attempt.
  const flying = new Map<number, Frame>()
  for (const f of snap.history) {
    if (f.kind !== 'DATA' || phaseAt(f, clock).kind !== 'flying') continue
    const prev = flying.get(f.seq)
    if (!prev || f.attempt > prev.attempt) flying.set(f.seq, f)
  }

  let parkedIndex = 0
  const rings = []
  for (const slot of snap.sender) {
    const remaining = timerRemaining(slot, clock)
    if (remaining === null) continue
    const fraction = Math.min(1, remaining / timeout)
    const f = flying.get(slot.seq)
    if (f && f.attempt === slot.attempts) {
      const progress = Math.min(1, Math.max(0, (clock - f.departTime) / (f.arriveTime - f.departTime)))
      rings.push(<TimerRing key={slot.seq} seq={slot.seq} fraction={fraction} position={[laneX(f, progress), laneY(f), 0]} />)
    } else {
      const col = parkedIndex % PARK_COLS
      const row = Math.floor(parkedIndex / PARK_COLS)
      parkedIndex += 1
      rings.push(
        <TimerRing
          key={slot.seq}
          parked
          seq={slot.seq}
          fraction={fraction}
          position={[-NODE_X + (col - 1) * PARK_GAP, 2.2 - row * PARK_GAP, 1.4]}
        />,
      )
    }
  }
  return <group>{rings}</group>
}
