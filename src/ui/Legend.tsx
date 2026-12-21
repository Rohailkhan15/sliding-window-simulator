import { Panel } from './Panel'

/** The colour key is on screen permanently: a projector audience cannot ask what amber means. */
const ITEMS = [
  { label: 'Not yet sent', swatch: 'bg-slate-200 border-slate-400' },
  { label: 'DATA in flight', swatch: 'bg-blue-600 border-blue-700' },
  { label: 'Retransmission', swatch: 'bg-amber-500 border-amber-700' },
  { label: 'ACK / acknowledged / delivered', swatch: 'bg-green-600 border-green-700' },
  { label: 'Buffered at receiver', swatch: 'bg-blue-100 border-blue-600 border-dashed' },
  { label: 'Lost / discarded', swatch: 'bg-red-600 border-red-700' },
]

export function Legend() {
  return (
    <Panel title="Colour key">
      <ul className="flex flex-col gap-1.5 text-sm text-slate-800">
        {ITEMS.map((i) => (
          <li key={i.label} className="flex items-center gap-2">
            <span className={`inline-block h-4 w-6 shrink-0 rounded border-2 ${i.swatch}`} />
            {i.label}
          </li>
        ))}
      </ul>
    </Panel>
  )
}
