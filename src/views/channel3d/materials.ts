import { BoxGeometry, MeshStandardMaterial, RingGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { C } from '../../ui/palette'
import { ACK_SIZE, DATA_SIZE } from './scene'

/**
 * Geometry and materials shared by every packet. Packets mount and unmount
 * constantly; allocating these per packet would churn the GPU for nothing.
 * They live for the whole page, so they are never disposed.
 */

export const dataGeometry = new RoundedBoxGeometry(...DATA_SIZE, 3, 0.1)
export const ackGeometry = new RoundedBoxGeometry(...ACK_SIZE, 3, 0.08)
export const shardGeometry = new BoxGeometry(0.22, 0.22, 0.22)
export const ringGeometry = new RingGeometry(0.55, 0.75, 40)
export const unitBox = new BoxGeometry(1, 1, 1)

function packetMaterial(colour: string) {
  // A little self-light keeps the meaning colour readable on the shaded faces too.
  return new MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.28, roughness: 0.45, metalness: 0.05 })
}

function nodeMaterial(colour: string) {
  // Deeper than the 2D faces because scene lighting washes colour out.
  // Without self-light the face turned from the lamp goes muddy grey.
  return new MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.45, roughness: 0.7 })
}

export const mat = {
  data: packetMaterial(C.data),
  retx: packetMaterial(C.retx),
  ack: packetMaterial(C.ack),
  lost: packetMaterial(C.lost),
  floor: new MeshStandardMaterial({ color: '#c3e3ec', emissive: '#c3e3ec', emissiveIntensity: 0.35, roughness: 0.95 }),
  dataLane: new MeshStandardMaterial({ color: '#bfdbfe', emissive: '#93c5fd', emissiveIntensity: 0.25, roughness: 0.8 }),
  ackLane: new MeshStandardMaterial({ color: '#bbf7d0', emissive: '#86efac', emissiveIntensity: 0.25, roughness: 0.8 }),
  arch: new MeshStandardMaterial({ color: '#7fa9b6', roughness: 0.6, metalness: 0.1 }),
  sender: nodeMaterial('#4fb3c9'),
  receiver: nodeMaterial('#6f93dc'),
  nodeAlarm: new MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.35, roughness: 0.7 }),
}
