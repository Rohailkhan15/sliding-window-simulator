import { motion } from 'motion/react'

export type Tab = 'simulate' | 'compare' | 'analysis' | 'concepts'

const TABS: { id: Tab; label: string }[] = [
  { id: 'simulate', label: 'Simulate' },
  { id: 'compare', label: 'Compare' },
  { id: 'analysis', label: 'Analysis' },
  { id: 'concepts', label: 'Concepts' },
]

/**
 * The view selector. The ink bar slides to the chosen view: the one motion
 * in the chrome, and it answers a click.
 */
export function Tabs({ value, onChange }: { value: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav aria-label="Views" className="flex h-full items-stretch gap-1">
      {TABS.map((t) => {
        const on = value === t.id
        return (
          <button
            key={t.id}
            aria-current={on ? 'page' : undefined}
            onClick={() => onChange(t.id)}
            className={`relative px-3 text-base transition-colors ${on ? 'font-semibold text-ink' : 'font-medium text-graphite hover:text-ink'}`}
          >
            {t.label}
            {on && (
              <motion.span
                layoutId="tab-bar"
                className="absolute inset-x-2 -bottom-px h-[3px] rounded-t-sm bg-ink"
                transition={{ type: 'spring', stiffness: 520, damping: 40 }}
              />
            )}
          </button>
        )
      })}
    </nav>
  )
}
