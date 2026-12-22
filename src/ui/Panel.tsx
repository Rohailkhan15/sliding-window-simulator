import type { ReactNode } from 'react'

interface PanelProps {
  title: ReactNode
  /** One line saying what concept the panel demonstrates; the viewer should never have to guess. */
  hint?: ReactNode
  children: ReactNode
}

/** A main-stage card, titled in the display face. */
export function Panel({ title, hint, children }: PanelProps) {
  return (
    <section className="card flex min-w-0 flex-col gap-3 p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-display text-headline-md">{title}</h2>
        {hint && <p className="max-w-[78ch] text-body-md text-on-surface-variant">{hint}</p>}
      </header>
      {children}
    </section>
  )
}

interface RailCardProps {
  title: string
  note?: ReactNode
  aside?: ReactNode
  children: ReactNode
  className?: string
}

/** A side-rail card: small capital heading, so the stage in the middle keeps the largest type. */
export function RailCard({ title, note, aside, children, className = '' }: RailCardProps) {
  return (
    <section aria-label={title} className={`card flex min-w-0 flex-col gap-3 p-4 ${className}`}>
      <header className="flex flex-col gap-0.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-label-sm tracking-wider text-on-surface-variant uppercase">{title}</h2>
          {aside}
        </div>
        {note && <p className="text-body-md text-on-surface-variant">{note}</p>}
      </header>
      {children}
    </section>
  )
}
