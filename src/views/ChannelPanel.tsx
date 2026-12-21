import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import type { SimSnapshot } from '../engine/types'
import { Panel } from '../ui/Panel'
import { Channel2D } from './Channel2D'
import { hasWebGL, recentTimeouts } from './channelShared'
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

const seg = 'rounded-md px-2.5 py-0.5 text-sm font-semibold'
const segOn = `${seg} bg-violet-700 text-white`
const segOff = `${seg} text-slate-700 hover:bg-slate-100`

export type ChannelMode = '3d' | '2d'

interface ChannelViewProps {
  snap: SimSnapshot
  clock: number
  timeout: number
  mode: ChannelMode
  preset: CameraPreset
  /** Canvas height in px for the 3D view; the 2D view sizes itself. */
  height?: number
}

/** Banner plus the 2D or 3D drawing, without a panel: Compare mode stacks two. */
export function ChannelView({ snap, clock, timeout, mode, preset, height = 250 }: ChannelViewProps) {
  const timeouts = recentTimeouts(snap)
  const flat = <Channel2D snap={snap} clock={clock} />
  return (
    <div className="relative">
      {/* Overlaid rather than in the header, so the panel never changes height mid-demo. */}
      {timeouts.length > 0 && (
        <div className="pointer-events-none absolute top-1 left-1/2 z-10 -translate-x-1/2 rounded-md bg-amber-100 px-3 py-1 text-center text-sm font-bold text-amber-900 shadow ring-2 ring-amber-500">
          ⏰ {timeouts.map((t) => t.text).join(' · ')}
        </div>
      )}
      {mode === '3d' ? (
        <Fallback3D fallback={flat}>
          <Suspense fallback={flat}>
            <Channel3D snap={snap} clock={clock} preset={preset} timeout={timeout} height={height} />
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
        <div role="radiogroup" aria-label="Camera" className="flex rounded-lg border border-slate-300 p-0.5">
          {CAMERA_PRESETS.map((p) => (
            <button key={p.id} role="radio" aria-checked={preset === p.id} className={preset === p.id ? segOn : segOff} onClick={() => onPreset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
      )}
      <div role="radiogroup" aria-label="View" className="flex rounded-lg border border-slate-300 p-0.5">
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

export function ChannelPanel({ snap, clock, timeout }: { snap: SimSnapshot; clock: number; timeout: number }) {
  const [webgl] = useState(hasWebGL)
  const [mode, setMode] = useState<ChannelMode>(webgl ? '3d' : '2d')
  const [preset, setPreset] = useState<CameraPreset>('side')

  return (
    <Panel
      title="Channel"
      hint={mode === '3d' ? 'DATA on the upper lane, ACKs return below. Rings are retransmission timers draining; a ring parked on the sender is still waiting for its ACK.' : 'DATA travels to the receiver on the upper lane, ACKs return on the lower lane. The channel decides up front which frames die.'}
      aside={<ViewToggles mode={mode} onMode={setMode} preset={preset} onPreset={setPreset} webgl={webgl} />}
    >
      <ChannelView snap={snap} clock={clock} timeout={timeout} mode={mode} preset={preset} />
    </Panel>
  )
}
