import { useId, useState, type PointerEvent } from 'react'
import { C } from './palette'
import { useSize } from './useSize'

/**
 * A small SVG line chart. Two protocol series at most, one y-axis, recessive
 * grid, 2px lines, 8px markers with a surface ring, names at the line ends,
 * and a crosshair tooltip on hover. Identity never rests on colour alone:
 * series also differ by dash and marker shape.
 */

export interface Series {
  id: string
  label: string
  /** Name at the line's end, where space is tight; the legend carries the full label. */
  short: string
  color: string
  dashed?: boolean
  marker: 'circle' | 'square'
  values: number[]
}

interface LineChartProps {
  title: string
  /** The takeaway, in words: what the viewer should conclude. */
  takeaway: string
  xs: number[]
  series: Series[]
  xFormat: (x: number) => string
  yFormat: (y: number) => string
  yLabel: string
  xLabel: string
  yMin?: number
  yMax?: number
  /** A horizontal reference line, such as the theoretical ceiling. */
  reference?: { y: number; label: string }
  className?: string
}

const M = { l: 52, r: 48, t: 12, b: 40 }

function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1
  const raw = span / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? raw
  const out: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Number(v.toFixed(10)))
  return out
}

function Marker({ kind, x, y, color }: { kind: Series['marker']; x: number; y: number; color: string }) {
  return kind === 'circle' ? (
    <circle cx={x} cy={y} r={4} fill={color} stroke="#fff" strokeWidth={2} />
  ) : (
    <rect x={x - 4} y={y - 4} width={8} height={8} rx={1.5} fill={color} stroke="#fff" strokeWidth={2} />
  )
}

export function LineChart({ title, takeaway, xs, series, xFormat, yFormat, yLabel, xLabel, yMin = 0, yMax, reference, className = '' }: LineChartProps) {
  const clipId = useId()
  // Drawn at the card's real size, so text stays 12px and rows of charts end level.
  const [plotRef, { w: W, h: H }] = useSize<HTMLDivElement>({ w: 640, h: 240 })
  const PW = Math.max(1, W - M.l - M.r)
  const PH = Math.max(1, H - M.t - M.b)
  const [hover, setHover] = useState<number | null>(null)
  const top = yMax ?? Math.max(...series.flatMap((s) => s.values), reference?.y ?? 0) * 1.08
  const ticks = niceTicks(yMin, top)
  const yTop = Math.max(top, ticks[ticks.length - 1])
  const x0 = xs[0]
  const x1 = xs[xs.length - 1]
  const px = (x: number) => M.l + ((x - x0) / (x1 - x0 || 1)) * PW
  const py = (y: number) => M.t + PH - ((y - yMin) / (yTop - yMin || 1)) * PH

  // End labels: nudge apart when two lines finish close together.
  const ends = series.map((s) => ({ s, y: py(s.values[s.values.length - 1]) })).sort((a, b) => a.y - b.y)
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const fx = ((e.clientX - box.left) / box.width) * PW
    const i = Math.round((fx / PW) * (xs.length - 1))
    setHover(Math.max(0, Math.min(xs.length - 1, i)))
  }

  return (
    <figure className={`card flex min-w-0 flex-col gap-3 p-5 ${className}`}>
      <figcaption className="flex flex-col gap-1">
        <h3 className="font-display text-headline-md">{title}</h3>
        <p className="text-body-md text-on-surface-variant">{takeaway}</p>
      </figcaption>

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-label-sm" aria-hidden>
        {series.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5">
            <svg width={26} height={12}>
              <line x1={1} y1={6} x2={25} y2={6} stroke={s.color} strokeWidth={2} strokeDasharray={s.dashed ? '5 3' : undefined} />
              <Marker kind={s.marker} x={13} y={6} color={s.color} />
            </svg>
            {s.label}
          </span>
        ))}
        {reference && (
          <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
            <svg width={26} height={12}><line x1={1} y1={6} x2={25} y2={6} stroke={C.muted} strokeWidth={1.5} strokeDasharray="2 3" /></svg>
            {reference.label}
          </span>
        )}
      </div>

      <div ref={plotRef} className="relative min-h-[15rem] flex-1 rounded border border-outline-variant bg-surface-lowest">
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" role="img" aria-label={`${title}. ${takeaway}`}>
          <defs>
            <clipPath id={clipId}><rect x={M.l} y={M.t - 6} width={PW} height={PH + 12} /></clipPath>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.l} x2={M.l + PW} y1={py(t)} y2={py(t)} stroke={C.line} />
              <text x={M.l - 8} y={py(t) + 4} textAnchor="end" fontSize={12} fill={C.muted}>{yFormat(t)}</text>
            </g>
          ))}
          {xs.map((x, i) =>
            i % 2 === 0 ? (
              <text key={x} x={px(x)} y={M.t + PH + 18} textAnchor="middle" fontSize={12} fill={C.muted}>{xFormat(x)}</text>
            ) : null,
          )}
          <line x1={M.l} x2={M.l + PW} y1={M.t + PH} y2={M.t + PH} stroke={C.axis} />
          <text x={M.l + PW / 2} y={H - 4} textAnchor="middle" fontSize={12} fill={C.ink} fontWeight={600}>{xLabel}</text>
          <text transform={`translate(13 ${M.t + PH / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill={C.ink} fontWeight={600}>{yLabel}</text>

          {reference && (
            <g>
              <line x1={M.l} x2={M.l + PW} y1={py(reference.y)} y2={py(reference.y)} stroke={C.muted} strokeWidth={1.5} strokeDasharray="2 3" />
              <text x={M.l + PW + 6} y={py(reference.y) + 4} fontSize={11} fill={C.muted}>{yFormat(reference.y)}</text>
            </g>
          )}

          <g clipPath={`url(#${clipId})`}>
            {series.map((s) => (
              <g key={s.id}>
                <polyline
                  points={s.values.map((v, i) => `${px(xs[i])},${py(v)}`).join(' ')}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? '6 4' : undefined}
                  strokeLinejoin="round"
                />
                {s.values.map((v, i) => <Marker key={i} kind={s.marker} x={px(xs[i])} y={py(v)} color={s.color} />)}
              </g>
            ))}
          </g>

          {ends.map(({ s, y }) => (
            <text key={s.id} x={M.l + PW + 8} y={y + 4} fontSize={13} fontWeight={700} fill={C.ink}>{s.short}</text>
          ))}

          {hover !== null && (
            <line x1={px(xs[hover])} x2={px(xs[hover])} y1={M.t} y2={M.t + PH} stroke={C.ink} strokeOpacity={0.35} />
          )}
          {/* Hit area wider than the marks: the whole plot answers to the pointer. */}
          <rect x={M.l} y={M.t} width={PW} height={PH} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
        </svg>

        {hover !== null && (
          <div
            className="pointer-events-none absolute top-2 rounded-sm bg-inverse-surface px-2.5 py-1.5 text-sm text-white"
            style={{ left: `${(px(xs[hover]) / W) * 100}%`, transform: px(xs[hover]) > W * 0.6 ? 'translateX(calc(-100% - 10px))' : 'translateX(10px)' }}
          >
            <div className="font-semibold">{xLabel}: {xFormat(xs[hover])}</div>
            {series.map((s) => (
              <div key={s.id} className="flex items-center gap-2 text-white/85">
                <svg width={10} height={10}><Marker kind={s.marker} x={5} y={5} color={s.color} /></svg>
                <span>{s.label}</span>
                <span className="ml-auto pl-3 font-semibold tabular-nums">{yFormat(s.values[hover])}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </figure>
  )
}
