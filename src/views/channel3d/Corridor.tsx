import { Edges } from '@react-three/drei'
import { C } from '../../ui/palette'
import { Label } from './Label'
import { mat, unitBox } from './materials'
import { ACK_Y, DATA_Y, FLOOR_Y, LANE_END, LANE_START, NODE_X } from './scene'

const LANE_LEN = LANE_END - LANE_START + 1.2
const POST_XS = [-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6]
const ARCH_Z = 1.15
const ARCH_H = 2.9

/**
 * The static set: floor, two lit lanes, and a row of posts behind them that
 * gives the link depth. Nothing stands in front: anything between the camera
 * and the lanes would hide a packet in side view.
 */
export function Corridor() {
  return (
    <group>
      <mesh geometry={unitBox} material={mat.floor} position={[0, FLOOR_Y - 0.05, 0]} scale={[26, 0.1, 9]} />

      <mesh geometry={unitBox} material={mat.dataLane} position={[0, DATA_Y - 0.44, 0]} scale={[LANE_LEN, 0.08, 0.95]} />
      <mesh geometry={unitBox} material={mat.ackLane} position={[0, ACK_Y - 0.33, 0]} scale={[LANE_LEN, 0.08, 0.95]} />
      <Label text="DATA  →" height={0.32} color={C.data} position={[LANE_START + 0.9, DATA_Y + 0.75, 0]} onTop={false} />
      <Label text="←  ACK" height={0.32} color={C.ack} position={[LANE_START + 0.9, ACK_Y - 0.62, 0.6]} onTop={false} />

      {POST_XS.map((x) => (
        <mesh key={x} geometry={unitBox} material={mat.arch} position={[x, FLOOR_Y + ARCH_H / 2, -ARCH_Z]} scale={[0.1, ARCH_H, 0.1]} />
      ))}
    </group>
  )
}

interface NodeProps {
  side: 'sender' | 'receiver'
  info: string
  alarm?: boolean
}

/** The two endpoints. The sender glows amber while a timeout is being handled. */
export function Node3D({ side, info, alarm = false }: NodeProps) {
  const x = side === 'sender' ? -NODE_X : NODE_X
  return (
    <group position={[x, 0, 0]}>
      <mesh geometry={unitBox} material={alarm ? mat.nodeAlarm : mat[side]} position={[0, FLOOR_Y + 1.5, 0]} scale={[2.2, 3, 2.6]}>
        <Edges color={alarm ? C.retx : C[side]} lineWidth={alarm ? 4 : 3} />
      </mesh>
      <Label text={side === 'sender' ? 'SENDER' : 'RECEIVER'} height={0.48} color={C[side]} position={[0, 3.55, 0]} onTop={false} />
      <Label text={info} height={0.36} color="#fff" bg={alarm ? C.retx : C[side]} position={[0, 2.95, 0]} onTop={false} />
    </group>
  )
}
