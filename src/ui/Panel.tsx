import type { ReactNode } from 'react'

interface PanelProps {
  title: string
  /** One line saying what concept the panel demonstrates; the viewer should never have to guess. */
  hint?: string
  aside?: ReactNode
  className?: string
  /** Identity stripe down the left edge (Compare mode: which protocol this is). */
  accent?: string
  children: ReactNode
}

export function Panel({ title, hint, aside, className = '', accent, children }: PanelProps) {
  return (
    <section
      className={`flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm ${className}`}
      style={accent ? { borderLeft: `6px solid ${accent}` } : undefined}
    >
      <header className="mb-2 flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight text-violet-800">{title}</h2>
          {hint && <p className="text-sm text-slate-600">{hint}</p>}
        </div>
        {aside}
      </header>
      {children}
    </section>
  )
}
