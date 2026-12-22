/**
 * The colour key, always on screen under the thing it decodes: a projector
 * audience cannot ask what amber means. Swatches copy the cells' own styling.
 */
const ITEMS = [
  { label: 'Not yet sent', swatch: 'border border-packet-unsent bg-surface-lowest' },
  { label: 'DATA in flight', swatch: 'bg-packet-data' },
  { label: 'Retransmission', swatch: 'bg-packet-retransmit' },
  { label: 'ACK, acknowledged, delivered', swatch: 'bg-packet-ack' },
  { label: 'Buffered at receiver', swatch: 'border-2 border-dashed border-packet-data bg-surface-variant' },
  { label: 'Lost or discarded', swatch: 'bg-packet-lost' },
]

export function Legend({ className = '' }: { className?: string }) {
  return (
    <ul aria-label="Colour key" className={`flex flex-wrap items-center gap-x-5 gap-y-2 text-label-sm ${className}`}>
      {ITEMS.map((i) => (
        <li key={i.label} className="flex items-center gap-2 whitespace-nowrap">
          <span className={`inline-block h-3.5 w-3.5 shrink-0 rounded-[4px] ${i.swatch}`} />
          {i.label}
        </li>
      ))}
    </ul>
  )
}
