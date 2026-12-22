import { motion } from 'motion/react'

export type Tab = 'simulate' | 'compare' | 'analysis' | 'concepts'

const TABS: { id: Tab; label: string }[] = [
  { id: 'simulate', label: 'Simulate' },
  { id: 'compare', label: 'Compare' },
  { id: 'analysis', label: 'Analysis' },
  { id: 'concepts', label: 'Concepts' },
]

/** The screen switcher. The white pill slides to the chosen screen, answering the click. */
export function Tabs({ value, onChange }: { value: Tab; onChange: (t: Tab) => void }) {
  return (
    // layoutRoot: the header is sticky, so the pill must be measured against the nav, not the scrolled page.
    <motion.nav layoutRoot aria-label="Views" className="inline-flex items-center gap-1 rounded-full border border-secondary bg-primary-container p-1">
      {TABS.map((t) => {
        const on = value === t.id
        return (
          <button
            key={t.id}
            aria-current={on ? 'page' : undefined}
            onClick={() => onChange(t.id)}
            className={`relative rounded-full px-4 py-1.5 text-label-lg transition-colors focus-visible:outline-white ${on ? 'text-primary' : 'text-white hover:bg-secondary'}`}
          >
            {on && (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 rounded-full bg-surface-lowest"
                transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              />
            )}
            <span className="relative">{t.label}</span>
          </button>
        )
      })}
    </motion.nav>
  )
}
