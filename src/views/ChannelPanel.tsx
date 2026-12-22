import { Component, lazy, Suspense, type ReactNode } from 'react'
import type { SimSnapshot } from '../engine/types'
import { Channel2D } from './Channel2D'
import { recentTimeouts } from './channelShared'
import { CAMERA_PRESETS, type CameraPreset } from './channel3d/scene'

// Kept out of the first render path: the 2D layer is usable while three.js boots.
const Channel3D = lazy(() => import('./channel3d/Channel3D'))

/**
 * If the lab machine's GPU or driver chokes on WebGL mid-demo, fall back to the
 * 2D channel instead of blanking the panel.
 */
class Fallback3D extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

const seg = 'rounded-sm px-2.5 py-1 text-label-sm whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40'
const segOn = `${seg} bg-primary text-white`
const segOff = `${seg} text-on-surface-variant enabled:hover:text-on-surface`

export type ChannelMode = '3d' | '2d'

interface ChannelViewProps {
  snap: SimSnapshot
  clock: number
  timeout: number
  mode: ChannelMode
  preset: CameraPreset
  /** Least height in px of the 3D view; it grows to fill its card. */
  minHeight?: number
  /** Viewport controls, overlaid in the channel's corner like a 3D tool's view switches. */
  controls?: ReactNode
}

/** Banner plus the 2D or 3D drawing, without a panel: Compare mode stacks two. */
export function ChannelView({ snap, clock, timeout, mode, preset, minHeight = 250, controls }: ChannelViewProps) {
  const timeouts = recentTimeouts(snap)
  // The flat drawing fills its frame edge to edge, so there the controls get their own strip.
  const flat = (
    <div className={`my-auto p-2 ${controls ? 'pb-14' : ''}`}>
      <Channel2D snap={snap} clock={clock} />
    </div>
  )
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden rounded-md border-2 border-outline-variant bg-surface-lowest">
      {/* Overlaid rather than in the header, so the panel never changes height mid-demo. */}
      {timeouts.length > 0 && (
        <div className="pointer-events-none absolute top-2 left-1/2 z-10 max-w-[90%] -translate-x-1/2 rounded border-2 border-packet-retransmit bg-surface-lowest px-3 py-1 text-center text-[15px] font-semibold text-on-surface">
          ⏰ {timeouts.map((t) => t.text).join('; ')}
        </div>
      )}
      {controls && <div className="absolute right-3 bottom-3 z-10">{controls}</div>}
      {mode === '3d' ? (
        <Fallback3D fallback={flat}>
          <Suspense fallback={flat}>
            <Channel3D snap={snap} clock={clock} preset={preset} timeout={timeout} minHeight={minHeight} />
          </Suspense>
        </Fallback3D>
      ) : (
        flat
      )}
    </div>
  )
}

interface ViewTogglesProps {
  mode: ChannelMode
  onMode: (m: ChannelMode) => void
  preset: CameraPreset
  onPreset: (p: CameraPreset) => void
  webgl: boolean
}

/** Camera and 3D/2D switches, shared by the single and Compare layouts. */
export function ViewToggles({ mode, onMode, preset, onPreset, webgl }: ViewTogglesProps) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      {mode === '3d' && (
        <div role="radiogroup" aria-label="Camera" className="flex rounded border border-outline-variant bg-surface-container p-0.5">
          {CAMERA_PRESETS.map((p) => (
            <button key={p.id} role="radio" aria-checked={preset === p.id} className={preset === p.id ? segOn : segOff} onClick={() => onPreset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
      )}
      <div role="radiogroup" aria-label="View" className="flex rounded border border-outline-variant bg-surface-container p-0.5">
        <button role="radio" aria-checked={mode === '3d'} disabled={!webgl} className={mode === '3d' ? segOn : segOff} onClick={() => onMode('3d')} title={webgl ? '' : 'WebGL is not available here'}>
          3D
        </button>
        <button role="radio" aria-checked={mode === '2d'} className={mode === '2d' ? segOn : segOff} onClick={() => onMode('2d')}>
          2D
        </button>
      </div>
    </div>
  )
}
