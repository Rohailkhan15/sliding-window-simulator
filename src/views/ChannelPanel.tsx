import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import type { SimSnapshot } from '../engine/types'
import { Panel } from '../ui/Panel'
import { Channel2D } from './Channel2D'
import { recentTimeouts } from './channelShared'
import { CAMERA_PRESETS, type CameraPreset } from './channel3d/scene'

// Kept out of the first render path: the 2D layer is usable while three.js boots.
const Channel3D = lazy(() => import('./channel3d/Channel3D'))

type Mode = '3d' | '2d'

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'))
  } catch {
    return false
  }
}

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

export function ChannelPanel({ snap, clock, timeout }: { snap: SimSnapshot; clock: number; timeout: number }) {
  const [webgl] = useState(hasWebGL)
  const [mode, setMode] = useState<Mode>(webgl ? '3d' : '2d')
  const [preset, setPreset] = useState<CameraPreset>('side')
  const timeouts = recentTimeouts(snap)
  const flat = <Channel2D snap={snap} clock={clock} />

  return (
    <Panel
      title="Channel"
      hint={mode === '3d' ? 'DATA on the upper lane, ACKs return below. Rings are retransmission timers draining; a ring parked on the sender is still waiting for its ACK.' : 'DATA travels to the receiver on the upper lane, ACKs return on the lower lane. The channel decides up front which frames die.'}
      aside={
        <div className="flex shrink-0 items-center gap-2">
          {mode === '3d' && (
            <div role="radiogroup" aria-label="Camera" className="flex rounded-lg border border-slate-300 p-0.5">
              {CAMERA_PRESETS.map((p) => (
                <button key={p.id} role="radio" aria-checked={preset === p.id} className={preset === p.id ? segOn : segOff} onClick={() => setPreset(p.id)}>
                  {p.label}
                </button>
              ))}
            </div>
          )}
          <div role="radiogroup" aria-label="View" className="flex rounded-lg border border-slate-300 p-0.5">
            <button role="radio" aria-checked={mode === '3d'} disabled={!webgl} className={mode === '3d' ? segOn : segOff} onClick={() => setMode('3d')} title={webgl ? '' : 'WebGL is not available here'}>
              3D
            </button>
            <button role="radio" aria-checked={mode === '2d'} className={mode === '2d' ? segOn : segOff} onClick={() => setMode('2d')}>
              2D
            </button>
          </div>
        </div>
      }
    >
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
              <Channel3D snap={snap} clock={clock} preset={preset} timeout={timeout} />
            </Suspense>
          </Fallback3D>
        ) : (
          flat
        )}
      </div>
    </Panel>
  )
}
