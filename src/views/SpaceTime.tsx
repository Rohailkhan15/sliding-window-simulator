import { useEffect } from 'react'
import type { Frame, SimSnapshot } from '../engine/types'
import { deathTime } from '../sim/frameTiming'
import { C } from '../ui/palette'
import { Panel } from '../ui/Panel'
import { useSize } from '../ui/useSize'

/**
 * The textbook space-time diagram, drawn from snapshot.history.
 *
 * Time runs left to right rather than downwards: the panel is wide and short,
 * and a horizontal timeline can grow without pushing the rest of the page off
 * a projector. Each frame is a slanted line from one node's timeline to the
 * other's, drawn only as far as the current clock.
 */

const PX_PER_TICK = 16
const PAD_L = 14
const LABEL_W = 84
const PAD_R = 40
const SENDER_Y = 34
const MIN_H = 210
/** Room under the receiver line for the tick numbers. */
const PAD_B = 34
const MIN_TICKS = 60

function tx(t: number) {
  return PAD_L + t * PX_PER_TICK
}

function frameColour(f: Frame): string {
  if (f.lost) return C.lost
  if (f.kind === 'ACK') return C.ack
  return f.isRetransmission ? C.retx : C.data
}

function FrameLine({ f, clock, receiverY }: { f: Frame; clock: number; receiverY: number }) {
  if (clock < f.departTime) return null
  const fromY = f.kind === 'DATA' ? SENDER_Y : receiverY
  const toY = f.kind === 'DATA' ? receiverY : SENDER_Y
  const end = f.lost ? deathTime(f) : f.arriveTime
  const shownEnd = Math.min(clock, end)
  const span = f.arriveTime - f.departTime
  const frac = span > 0 ? (shownEnd - f.departTime) / span : 1
  const x1 = tx(f.departTime)
  const y1 = fromY
  const x2 = tx(shownEnd)
  const y2 = fromY + (toY - fromY) * frac
  const colour = frameColour(f)
  const died = f.lost && clock >= end

  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={2.5} strokeDasharray={f.lost ? '6 4' : undefined} />
      {f.kind === 'DATA' && (
        <text x={x1 + 2} y={y1 - 6} fontSize={12} fontWeight={700} fill={colour}>
          {f.seq}
        </text>
      )}
      {/* ACK labels sit below the sender line, DATA labels above it, so the two never collide. */}
      {f.kind === 'ACK' && clock >= f.arriveTime && !f.lost && (
        <text x={x2} y={y2 + 15} textAnchor="middle" fontSize={11} fontWeight={700} fill={colour}>
          A{f.seq}
        </text>
      )}
      {died && (
        <path d={`M ${x2 - 6} ${y2 - 6} L ${x2 + 6} ${y2 + 6} M ${x2 + 6} ${y2 - 6} L ${x2 - 6} ${y2 + 6}`} stroke={C.lost} strokeWidth={3.5} strokeLinecap="round" />
      )}
    </g>
  )
}

interface SpaceTimeProps {
  snap: SimSnapshot
  clock: number
}

export function SpaceTime({ snap, clock }: SpaceTimeProps) {
  const [scrollRef, { h: H }] = useSize<HTMLDivElement>({ w: 600, h: MIN_H })
  const receiverY = H - PAD_B
  const ticks = Math.max(MIN_TICKS, Math.ceil(clock) + 12)
  const width = tx(ticks) + PAD_R
  const nowX = tx(clock)
  const timeouts = snap.events.filter((e) => e.label === 'TIMEOUT' && e.time <= clock)

  // Keep "now" in view. Scroll position is viewing state, not simulation
  // state, so it is safe to manage here.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const margin = 120
    if (nowX > el.scrollLeft + el.clientWidth - margin) el.scrollLeft = nowX - el.clientWidth + margin
    else if (nowX < el.scrollLeft + PAD_L) el.scrollLeft = Math.max(0, nowX - PAD_L - margin)
  }, [nowX, scrollRef])

  return (
    <Panel
      title="Space-time diagram"
      hint="Each line is one frame. ✕ is a loss, ⏰ a timeout."
    >
      <div className="flex flex-1 rounded border border-outline-variant bg-surface-lowest p-3">
      {/* Pinned outside the scroller so the axis names survive a long run. */}
      <div className="relative shrink-0" style={{ width: LABEL_W }}>
      <svg className="absolute top-0 left-0" width={LABEL_W} height={H} aria-hidden>
        <text x={0} y={SENDER_Y + 5} fontSize={15} fontWeight={600} fill={C.ink}>Sender</text>
        <text x={0} y={receiverY + 5} fontSize={15} fontWeight={600} fill={C.ink}>Receiver</text>
      </svg>
      </div>
      <div ref={scrollRef} className="relative min-w-0 flex-1 overflow-x-auto overflow-y-hidden" style={{ minHeight: MIN_H }}>
        <svg className="absolute top-0 left-0" width={width} height={H} role="img" aria-label="Space-time diagram of every frame sent">
          {/* time grid */}
          {Array.from({ length: Math.floor(ticks / 5) + 1 }, (_, i) => i * 5).map((t) => (
            <g key={t}>
              <line x1={tx(t)} y1={SENDER_Y} x2={tx(t)} y2={receiverY} stroke={C.line} strokeWidth={1} />
              <text x={tx(t)} y={H - 6} textAnchor="middle" fontSize={11} fill={C.muted}>{t}</text>
            </g>
          ))}

          {/* the two timelines */}
          <line x1={PAD_L} y1={SENDER_Y} x2={width - PAD_R / 2} y2={SENDER_Y} stroke={C.ink} strokeWidth={2} />
          <line x1={PAD_L} y1={receiverY} x2={width - PAD_R / 2} y2={receiverY} stroke={C.ink} strokeWidth={2} />

          {snap.history.map((f) => <FrameLine key={f.id} f={f} clock={clock} receiverY={receiverY} />)}

          {timeouts.map((e) => (
            <g key={e.id} transform={`translate(${tx(e.time)}, ${SENDER_Y})`}>
              <circle r={9} fill="#fff" stroke={C.retx} strokeWidth={2.5} />
              <text y={-13} textAnchor="middle" fontSize={13}>⏰</text>
            </g>
          ))}

          {/* now */}
          <line x1={nowX} y1={SENDER_Y - 22} x2={nowX} y2={receiverY + 12} stroke={C.sender} strokeWidth={2} strokeDasharray="4 3" />
          <text x={Math.max(nowX, 28)} y={SENDER_Y - 25} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.sender}>now ({Math.floor(clock)})</text>
        </svg>
      </div>
      </div>
    </Panel>
  )
}
