import type { ReactNode } from 'react'

interface PanelProps {
  title: ReactNode
  /** One line saying what concept the panel demonstrates; the viewer should never have to guess. */
  hint?: ReactNode
  aside?: ReactNode
  className?: string
  /** Identity colour down the left edge (Compare: which protocol this plate is). */
  accent?: string
  children: ReactNode
}

/**
 * A plate: one of the few raised surfaces on the chassis. Only things the
 * audience watches get a plate (the apparatus, the space-time trace, charts);
 * controls and readouts sit directly on the chassis.
 */
export function Panel({ title, hint, aside, className = '', accent, children }: PanelProps) {
  return (
    <section
      className={`flex min-h-0 flex-col rounded-md border border-hair bg-plate ${className}`}
      style={accent ? { boxShadow: `inset 4px 0 0 ${accent}` } : undefined}
    >
      <header className="flex items-start justify-between gap-4 border-b border-hair-soft px-4 pt-3 pb-2.5">
        <div className="min-w-0">
          <h2 className="text-[17px] leading-tight font-semibold text-ink">{title}</h2>
          {hint && <p className="mt-0.5 max-w-[72ch] text-sm leading-snug text-graphite">{hint}</p>}
        </div>
        {aside}
      </header>
      <div className="flex min-h-0 flex-1 flex-col px-4 py-3">{children}</div>
    </section>
  )
}

/** A titled group sitting directly on the chassis, for the side rails. */
export function RailSection({
  title,
  note,
  aside,
  children,
  className = '',
}: {
  title: string
  note?: ReactNode
  aside?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`flex min-h-0 flex-col ${className}`}>
      <header className="mb-2 flex items-baseline justify-between gap-2 border-b border-hair pb-1.5">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {aside}
      </header>
      {note && <p className="-mt-0.5 mb-2 text-[13px] leading-snug text-graphite">{note}</p>}
      {children}
    </section>
  )
}
