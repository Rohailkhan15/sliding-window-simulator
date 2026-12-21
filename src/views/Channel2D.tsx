import type { Frame, SimSnapshot } from '../engine/types'
import { eventsAtTick, phaseAt, WRECK_TICKS } from '../sim/frameTiming'
import { C } from '../ui/palette'
import { Panel } from '../ui/Panel'

/**
 * The 2D channel. Phase 4 replaces it with a 3D one; this stays as the
 * fallback, so it has to teach on its own: which frame, which direction,
 * whether it is a resend, and exactly where a loss happened.
 */

const W = 1000
const H = 230
const NODE_W = 120
const BOX_W = 54
const BOX_H = 40
// Inset by half a frame so a frame at progress 0 or 1 sits beside its node, not on top of it.
const LANE_X0 = NODE_W + 16 + BOX_W / 2
const LANE_X1 = W - NODE_W - 16 - BOX_W / 2
const DATA_Y = 78
const ACK_Y = 168

function frameX(f: Frame, progress: number): number {
  const p = f.kind === 'DATA' ? progress : 1 - progress
  return LANE_X0 + p * (LANE_X1 - LANE_X0)
}

function FrameGlyph({ f, x }: { f: Frame; x: number }) {
  const y = f.kind === 'DATA' ? DATA_Y : ACK_Y
  const fill = f.kind === 'ACK' ? C.ack : f.isRetransmission ? C.retx : C.data
  const text = f.kind === 'DATA' && f.isRetransmission ? C.ink : '#fff'
  return (
    <g transform={`translate(${x - BOX_W / 2}, ${y - BOX_H / 2})`}>
      <rect width={BOX_W} height={BOX_H} rx={7} fill={fill} stroke={C.ink} strokeOpacity={0.25} strokeWidth={1.5} />
      <text x={BOX_W / 2} y={f.kind === 'ACK' ? 17 : 27} textAnchor="middle" fill={text} fontSize={f.kind === 'ACK' ? 12 : 20} fontWeight={700} fontFamily="ui-monospace, monospace">
        {f.kind === 'ACK' ? 'ACK' : f.seq}
      </text>
      {f.kind === 'ACK' && (
        <text x={BOX_W / 2} y={34} textAnchor="middle" fill="#fff" fontSize={16} fontWeight={700} fontFamily="ui-monospace, monospace">
          {f.seq}
        </text>
      )}
      {f.attempt > 1 && (
        <g transform={`translate(${BOX_W - 8}, -6)`}>
          <circle r={11} fill="#fff" stroke={C.retx} strokeWidth={2} />
          <text y={4} textAnchor="middle" fontSize={11} fontWeight={800} fill={C.retx}>×{f.attempt}</text>
        </g>
      )}
    </g>
  )
}

/** A destroyed frame: a red burst that fades over WRECK_TICKS, pinned where it died. */
function Wreck({ f, x, age }: { f: Frame; x: number; age: number }) {
  const y = f.kind === 'DATA' ? DATA_Y : ACK_Y
  const fade = 1 - age / WRECK_TICKS
  const spread = 6 + age * 14
  return (
    <g transform={`translate(${x}, ${y})`} opacity={0.25 + 0.75 * fade}>
      <circle r={22 + age * 10} fill={C.lost} opacity={0.15} />
      <path d={`M ${-14 - spread / 3} ${-14 - spread / 3} L ${14 + spread / 3} ${14 + spread / 3} M ${14 + spread / 3} ${-14 - spread / 3} L ${-14 - spread / 3} ${14 + spread / 3}`} stroke={C.lost} strokeWidth={6} strokeLinecap="round" />
      <text y={-30 - age * 4} textAnchor="middle" fill={C.lost} fontSize={15} fontWeight={800}>
        LOST {f.kind === 'ACK' ? `ACK ${f.seq}` : `seq ${f.seq}`}
      </text>
    </g>
  )
}

interface NodeProps {
  x: number
  title: string
  lines: string[]
  flash?: boolean
}

function Node({ x, title, lines, flash }: NodeProps) {
  return (
    <g transform={`translate(${x}, 24)`}>
      <rect width={NODE_W} height={H - 48} rx={12} fill={flash ? '#fef3c7' : '#f8fafc'} stroke={flash ? C.retx : C.ink} strokeWidth={flash ? 4 : 2} />
      <text x={NODE_W / 2} y={30} textAnchor="middle" fontSize={18} fontWeight={800} fill={C.ink}>{title}</text>
      {lines.filter(Boolean).map((l, i) => (
        <text key={l} x={NODE_W / 2} y={60 + i * 22} textAnchor="middle" fontSize={14} fill={C.muted} fontFamily="ui-monospace, monospace">{l}</text>
      ))}
    </g>
  )
}

interface Channel2DProps {
  snap: SimSnapshot
  clock: number
}

export function Channel2D({ snap, clock }: Channel2DProps) {
  const tick = snap.time
  // History, not just snap.frames: a lost frame's wreckage stays visible for a
  // moment after the engine has forgotten it.
  const visible = snap.history
    .map((f) => ({ f, phase: phaseAt(f, clock) }))
    .filter(({ phase }) => phase.kind === 'flying' || phase.kind === 'wreck')
  const queued = snap.frames.filter((f) => f.kind === 'DATA' && clock < f.departTime).length
  // Held for two ticks: when stepping, a one-tick banner vanishes the moment
  // the presenter presses → to show its consequence.
  const timeouts = [...eventsAtTick(snap.events, tick - 1), ...eventsAtTick(snap.events, tick)].filter(
    (e) => e.label === 'TIMEOUT',
  )

  return (
    <Panel
      title="Channel"
      hint="DATA travels right on the upper lane, ACKs return on the lower lane. The channel decides up front which frames die."
    >
      <div className="relative">
      {/* Overlaid rather than in the header, so the panel never changes height mid-demo. */}
      {timeouts.length > 0 && (
        <div className="absolute top-0 left-1/2 z-10 -translate-x-1/2 rounded-md bg-amber-100 px-3 py-1 text-center text-sm font-bold text-amber-900 shadow ring-2 ring-amber-500">
          ⏰ {timeouts.map((t) => t.text).join(' · ')}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label="Frames travelling between sender and receiver">
        <defs>
          <marker id="arrowR" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill={C.muted} />
          </marker>
        </defs>

        {/* lanes */}
        <line x1={LANE_X0} y1={DATA_Y} x2={LANE_X1} y2={DATA_Y} stroke={C.line} strokeWidth={BOX_H + 10} strokeLinecap="round" />
        <line x1={LANE_X0} y1={ACK_Y} x2={LANE_X1} y2={ACK_Y} stroke={C.line} strokeWidth={BOX_H + 10} strokeLinecap="round" />
        <line x1={LANE_X0 + 30} y1={DATA_Y - 34} x2={LANE_X1 - 30} y2={DATA_Y - 34} stroke={C.muted} strokeWidth={1.5} markerEnd="url(#arrowR)" />
        <text x={LANE_X0 + 30} y={DATA_Y - 40} fontSize={13} fill={C.muted} fontWeight={600}>DATA →</text>
        <line x1={LANE_X1 - 30} y1={ACK_Y + 34} x2={LANE_X0 + 30} y2={ACK_Y + 34} stroke={C.muted} strokeWidth={1.5} markerEnd="url(#arrowR)" />
        <text x={LANE_X1 - 30} y={ACK_Y + 50} textAnchor="end" fontSize={13} fill={C.muted} fontWeight={600}>← ACK</text>

        <Node
          x={0}
          title="Sender"
          flash={timeouts.length > 0}
          lines={[`base ${snap.base}`, `next ${snap.nextSeq}`, queued > 0 ? `queued ${queued}` : '']}
        />
        <Node x={W - NODE_W} title="Receiver" lines={[`expects ${snap.rcvBase}`, `deliv. ${snap.stats.delivered}`]} />

        {visible.map(({ f, phase }) =>
          phase.kind === 'wreck' ? (
            <Wreck key={f.id} f={f} x={frameX(f, phase.progress)} age={phase.age} />
          ) : phase.kind === 'flying' ? (
            <FrameGlyph key={f.id} f={f} x={frameX(f, phase.progress)} />
          ) : null,
        )}
      </svg>
      </div>
    </Panel>
  )
}
