export type Tab = 'simulate' | 'compare' | 'analysis' | 'concepts'

const TABS: { id: Tab; label: string }[] = [
  { id: 'simulate', label: 'Simulate' },
  { id: 'compare', label: 'Compare' },
  { id: 'analysis', label: 'Analysis' },
  { id: 'concepts', label: 'Concepts' },
]

export function Tabs({ value, onChange }: { value: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav aria-label="Views" className="flex gap-1 rounded-lg bg-slate-100 p-1">
      {TABS.map((t) => (
        <button
          key={t.id}
          aria-current={value === t.id ? 'page' : undefined}
          onClick={() => onChange(t.id)}
          className={`rounded-md px-3 py-1 text-base font-bold transition-colors ${
            value === t.id ? 'bg-white text-violet-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t.label}
        </button>
      ))}
    </nav>
  )
}
