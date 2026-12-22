import { useEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { CameraControls } from '@react-three/drei'
import CameraControlsImpl from 'camera-controls'
import type { SimSnapshot } from '../../engine/types'
import { phaseAt } from '../../sim/frameTiming'
import { queuedCount, recentTimeouts } from '../channelShared'
import { Corridor, Node3D } from './Corridor'
import { Packet, Wreck } from './Packets'
import { TimerRings } from './TimerRings'
import { CAMERA_FOV, CAMERA_PRESETS, presetPosition, type CameraPreset } from './scene'

/**
 * Moves the camera when a preset is picked, then leaves the user free to orbit.
 * Camera position is viewing state, not simulation state, so it may animate on
 * its own without breaking the (snapshot, clock) rule.
 */
function CameraRig({ preset }: { preset: CameraPreset }) {
  const ref = useRef<CameraControlsImpl>(null)
  const lastPreset = useRef<CameraPreset | null>(null)
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height))

  useEffect(() => {
    const c = ref.current
    if (!c) return
    // The wheel scrolls the page, not the camera: on a short screen the
    // presenter must be able to scroll past the canvas.
    c.mouseButtons.wheel = CameraControlsImpl.ACTION.NONE
    c.minPolarAngle = 0.15
    c.maxPolarAngle = Math.PI / 2 - 0.04
    c.minDistance = 8
    c.maxDistance = 70
  }, [])

  useEffect(() => {
    const c = ref.current
    const p = CAMERA_PRESETS.find((x) => x.id === preset)
    if (!c || !p) return
    // Re-fit on resize too (window resize, 1080p projector vs laptop), but
    // only animate when the presenter actually picked a new preset.
    const animate = lastPreset.current !== null && lastPreset.current !== preset
    void c.setLookAt(...presetPosition(p, aspect), ...p.target, animate)
    lastPreset.current = preset
  }, [preset, aspect])

  return <CameraControls ref={ref} makeDefault smoothTime={0.45} />
}

interface Channel3DProps {
  snap: SimSnapshot
  clock: number
  preset: CameraPreset
  timeout: number
  minHeight: number
}

export default function Channel3D({ snap, clock, preset, timeout, minHeight }: Channel3DProps) {
  const visible = snap.history.map((f) => ({ f, phase: phaseAt(f, clock) }))
  const queued = queuedCount(snap, clock)
  const alarm = recentTimeouts(snap).length > 0

  return (
    <div style={{ minHeight }} className="relative w-full flex-1" aria-label="3D view of frames travelling between sender and receiver" role="img">
      {/* Render on demand: a paused simulation costs no GPU time, which matters on integrated graphics. */}
      {/* Absolute, so the canvas follows its box and never holds it open. */}
      <div className="absolute inset-0">
      <Canvas frameloop="demand" dpr={[1, 1.75]} camera={{ fov: CAMERA_FOV, position: presetPosition(CAMERA_PRESETS[0], 3), near: 0.1, far: 120 }} gl={{ antialias: true }}>
        <color attach="background" args={['#ffffff']} />
        <hemisphereLight args={['#ffffff', '#cbd5e1', 1.1]} />
        <directionalLight position={[6, 12, 8]} intensity={1.6} />
        <directionalLight position={[-8, 5, -6]} intensity={0.35} />

        <Corridor />
        <Node3D side="sender" alarm={alarm} info={`base ${snap.base} · next ${snap.nextSeq}${queued ? ` · queued ${queued}` : ''}`} />
        <Node3D side="receiver" info={`expects ${snap.rcvBase}`} />

        {visible.map(({ f, phase }) =>
          phase.kind === 'flying' ? (
            <Packet key={f.id} f={f} progress={phase.progress} />
          ) : phase.kind === 'wreck' ? (
            <Wreck key={f.id} f={f} age={phase.age} />
          ) : null,
        )}

        <TimerRings snap={snap} clock={clock} timeout={timeout} />

        <CameraRig preset={preset} />
      </Canvas>
      </div>
    </div>
  )
}
