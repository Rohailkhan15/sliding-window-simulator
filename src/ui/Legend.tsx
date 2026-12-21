/**
 * The colour key, printed along the foot of the apparatus it decodes, like
 * the legend on an instrument's faceplate. It stays on screen permanently: a
 * projector audience cannot ask what amber means.
 */
const ITEMS = [
  { label: 'Not yet sent', swatch: 'bg-slate-100 border-slate-400' },
  { label: 'DATA in flight', swatch: 'bg-blue-600 border-blue-700' },
  { label: 'Retransmission', swatch: 'bg-amber-500 border-amber-700' },
  { label: 'ACK, acknowledged, delivered', swatch: 'bg-green-600 border-green-700' },
  { label: 'Buffered at receiver', swatch: 'bg-blue-100 border-blue-600 border-dashed' },
  { label: 'Lost or discarded', swatch: 'bg-red-600 border-red-700' },
]

export function Legend({ className = '' }: { className?: string }) {
  return (
    <ul aria-label="Colour key" className={`flex flex-wrap items-center gap-x-5 gap-y-1 text-[13.5px] text-ink-2 ${className}`}>
      {ITEMS.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5 whitespace-nowrap">
          <span className={`inline-block h-3.5 w-5 shrink-0 rounded-[3px] border-2 ${i.swatch}`} />
          {i.label}
        </li>
      ))}
    </ul>
  )
}
