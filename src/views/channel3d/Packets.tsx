import { DoubleSide } from 'three'
import type { Frame } from '../../engine/types'
import { WRECK_TICKS } from '../../sim/frameTiming'
import { C } from '../../ui/palette'
import { Label } from './Label'
import { ackGeometry, dataGeometry, mat, ringGeometry, shardGeometry } from './materials'
import { ACK_SIZE, DATA_SIZE, laneX, laneY } from './scene'

/**
 * A frame in flight. Lost frames look identical until the moment they die:
 * the sender cannot know a frame is doomed, so neither should the audience.
 */
export function Packet({ f, progress }: { f: Frame; progress: number }) {
  const isAck = f.kind === 'ACK'
  const material = isAck ? mat.ack : f.isRetransmission ? mat.retx : mat.data
  const size = isAck ? ACK_SIZE : DATA_SIZE
  return (
    <group position={[laneX(f, progress), laneY(f), 0]}>
      <mesh geometry={isAck ? ackGeometry : dataGeometry} material={material} />
      <Label text={isAck ? `ACK ${f.seq}` : String(f.seq)} height={isAck ? 0.3 : 0.5} color={f.isRetransmission && !isAck ? C.ink : '#fff'} />
      {f.attempt > 1 && (
        <Label text={`×${f.attempt}`} height={0.3} color={C.retx} bg="#fff" border={C.retx} position={[size[0] / 2, size[1] / 2 + 0.12, 0]} />
      )}
    </group>
  )
}

/** Cheap deterministic pseudo-random in [−1, 1]: the same frame always shatters the same way. */
function jitter(id: number, k: number): number {
  const s = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453
  return (s - Math.floor(s)) * 2 - 1
}

const SHARDS = 10
const GRAVITY = 2.2

/**
 * A destroyed frame, `age` ticks after it died. Every shard position is a pure
 * function of age, so stepping back and forth replays the break-up exactly.
 */
export function Wreck({ f, age }: { f: Frame; age: number }) {
  const t = age / WRECK_TICKS // 0..1
  const x = laneX(f, f.lossPoint)
  const y = laneY(f)
  const base = f.kind === 'ACK' ? mat.ack : f.isRetransmission ? mat.retx : mat.data

  const ringOpacity = 0.7 * (1 - t)

  const shards = Array.from({ length: SHARDS }, (_, i) => {
    const vx = jitter(f.id, i) * 1.4
    const vy = 0.8 + Math.abs(jitter(f.id, i + 20)) * 1.6
    const vz = jitter(f.id, i + 40) * 1.4
    const shrink = 1 - 0.6 * t
    return {
      key: i,
      position: [x + vx * age, y + vy * age - 0.5 * GRAVITY * age * age, vz * age] as [number, number, number],
      rotation: [age * 6 * jitter(f.id, i + 60), age * 6 * jitter(f.id, i + 80), 0] as [number, number, number],
      scale: shrink,
      // Half the shards keep the frame's colour so the viewer can see *what* died.
      material: i % 2 === 0 ? mat.lost : base,
    }
  })

  return (
    <group>
      {shards.map((s) => (
        <mesh key={s.key} geometry={shardGeometry} material={s.material} position={s.position} rotation={s.rotation} scale={s.scale} />
      ))}
      {/* Two crossed shock rings, so the burst reads from the side and down the pipe.
          They fade, so each gets its own material (R3F disposes it on unmount). */}
      {[0, Math.PI / 2].map((ry) => (
        <mesh key={ry} geometry={ringGeometry} position={[x, y, 0]} rotation={[0, ry, 0]} scale={1 + t * 2.2}>
          <meshBasicMaterial color={C.lost} transparent opacity={ringOpacity} side={DoubleSide} depthWrite={false} />
        </mesh>
      ))}
      <Label
        text={`LOST ${f.kind === 'ACK' ? `ACK ${f.seq}` : `seq ${f.seq}`}`}
        height={0.42}
        color="#fff"
        bg={C.lost}
        position={[x, y + 0.95 + t * 0.4, 0]}
        opacity={Math.min(1, 1.6 * (1 - t))}
      />
    </group>
  )
}
