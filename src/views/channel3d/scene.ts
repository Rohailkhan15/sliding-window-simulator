import type { Frame } from '../../engine/types'

/** World layout. Sender on the left (−x), receiver on the right (+x). */
export const LANE_START = -7.6
export const LANE_END = 7.6
export const NODE_X = 9.5
export const DATA_Y = 1.75
export const ACK_Y = 0.6
export const FLOOR_Y = -0.2

export const DATA_SIZE: [number, number, number] = [0.95, 0.72, 0.72]
export const ACK_SIZE: [number, number, number] = [0.8, 0.5, 0.5]

/** Same mapping as the 2D view: DATA moves +x, ACKs move −x. */
export function laneX(f: Frame, progress: number): number {
  const p = f.kind === 'DATA' ? progress : 1 - progress
  return LANE_START + p * (LANE_END - LANE_START)
}

export function laneY(f: Frame): number {
  return f.kind === 'DATA' ? DATA_Y : ACK_Y
}

export type CameraPreset = 'side' | 'overview' | 'pipe'

export interface PresetDef {
  id: CameraPreset
  label: string
  target: [number, number, number]
  /** Direction from the target towards the camera; its length does not matter. */
  direction: [number, number, number]
  /**
   * World-space width and height that must stay in frame. The distance is
   * derived from the canvas aspect, because the panel is very wide on a
   * projector and narrow on a laptop; a fixed distance wastes one or the other.
   */
  fit: { width: number; height: number }
}

/**
 * Side-on is the default because it reads like the space-time diagram: time
 * flows left to right. Down-the-pipe shows packets queuing behind each other.
 */
export const CAMERA_PRESETS: PresetDef[] = [
  { id: 'side', label: 'Side', target: [0, 1.6, 0], direction: [0, 0.2, 1], fit: { width: 23.5, height: 5.2 } },
  { id: 'overview', label: 'Overview', target: [0.5, 0.9, 0], direction: [-0.45, 0.7, 0.9], fit: { width: 27, height: 9 } },
  // Raised and swung a little off-axis: dead on, the DATA and ACK lanes would project on top of each other.
  { id: 'pipe', label: 'Down the pipe', target: [0.8, 1.0, 0], direction: [-1, 0.42, 0.3], fit: { width: 9, height: 7.5 } },
]

// Narrow lens: a wide one exaggerates depth so near objects swamp the packets.
export const CAMERA_FOV = 22

/** Camera position for a preset at a given canvas aspect ratio (width / height). */
export function presetPosition(p: PresetDef, aspect: number): [number, number, number] {
  const tanHalf = Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180)
  const dist = Math.max(p.fit.height / 2 / tanHalf, p.fit.width / 2 / (tanHalf * aspect))
  const [dx, dy, dz] = p.direction
  const len = Math.hypot(dx, dy, dz)
  return [p.target[0] + (dx / len) * dist, p.target[1] + (dy / len) * dist, p.target[2] + (dz / len) * dist]
}
