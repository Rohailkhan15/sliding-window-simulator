import artwork from '../assets/hero.jpg'
import { Icon } from './icons'

/** The opening banner on Simulate: says what this is, and offers the comparison it all leads to. */
export function Hero({ onCompare }: { onCompare: () => void }) {
  return (
    <section aria-label="Simulator overview" className="relative overflow-hidden border-b border-outline-variant bg-surface-bright">
      <img src={artwork} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right select-none" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-surface-low/95 via-surface-low/75 to-transparent" />
      <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-5 2xl:py-7">
        <div className="flex max-w-2xl flex-col gap-1.5">
          <h2 className="font-display text-[32px] leading-9 font-bold tracking-[-0.75px] text-balance text-primary 2xl:text-display-lg">
            Sliding Window Protocol Lab
          </h2>
          <p className="text-body-lg text-pretty text-on-surface-variant">
            Watch Go-Back-N and Selective Repeat deliver frames over a lossy link. Step tick by tick, or compare both live.
          </p>
        </div>
        <button
          onClick={onCompare}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-label-lg text-white transition-colors hover:bg-primary-container"
        >
          Compare side by side
          <Icon name="arrow" />
        </button>
      </div>
    </section>
  )
}
