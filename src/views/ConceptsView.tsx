import type { ReactNode } from 'react'
import type { Tab } from '../ui/Tabs'
import { Icon } from '../ui/icons'

/**
 * Viva support, kept to what fits in a glance. The buttons load the scenario
 * that proves the claim, so the simulator does the long explaining.
 */

interface ConceptsViewProps {
  onTry: (scenarioId: string, tab: Tab) => void
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card flex flex-col gap-4 p-6">
      <h2 className="font-display text-headline-lg">{title}</h2>
      <div className="flex flex-1 flex-col gap-4 text-[17px] leading-[26px] text-pretty [&_b]:font-semibold">{children}</div>
    </section>
  )
}

function Try({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      // mt-auto lines the buttons up when two sections sit side by side.
      className="mt-auto inline-flex items-center gap-2 self-start rounded bg-primary px-4 py-2.5 text-label-lg text-white transition-colors hover:bg-primary-container"
    >
      <Icon name="play" />
      {label}
    </button>
  )
}

const COMPARE_ROWS: [string, string, string][] = [
  ['Out-of-order packet', 'Discarded', 'Buffered'],
  ['ACK', 'Cumulative: all up to n', 'Individual: only n'],
  ['Timers', 'One', 'One per packet'],
  ['On timeout', 'Resend the whole window', 'Resend one packet'],
  ['Largest window (m-bit numbers)', '2ᵐ − 1', '2ᵐ⁻¹'],
]

const VIVA: [string, string][] = [
  ['Is Selective Repeat always better?', 'No. When only ACKs are lost, Go-Back-N wins: a later cumulative ACK covers the lost one.'],
  ['Is the comparison fair?', 'Yes. The seed decides which packets are lost, so both protocols face the same channel.'],
  ['Efficiency or utilisation?', 'Efficiency is delivered ÷ sent. Utilisation is how busy the link was, with a ceiling of N / (1 + 2a), where a is the delay.'],
  ['Why is the SR window at most half the sequence numbers?', 'Otherwise the receiver could mistake an old resent packet for a new one.'],
]

const MEMBERS: [string, string][] = [
  ['Ishmal Khalid', 'F25607207'],
  ['Muhammad Musa', 'F25607234'],
  ['Rohail Khan Shinwari', 'F25607214'],
]

export function ConceptsView({ onTry }: ConceptsViewProps) {
  return (
    <article className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-2">
      <div className="lg:col-span-2">
        <Section title="Sliding window">
          <ul className="flex flex-col gap-2">
            <li>
              <b>Flow control:</b> the sender may have at most N unacknowledged packets. Each ACK slides the window forward.
            </li>
            <li>
              <b>Error control:</b> if no ACK arrives before the timer runs out, the packet is sent again.
            </li>
          </ul>
          <Try label="Watch the window slide" onClick={() => onTry('clean', 'simulate')} />
        </Section>
      </div>

      <Section title="Go-Back-N">
        <p>The receiver accepts packets only in order. After a loss, the sender resends that packet and everything sent after it.</p>
        <p>Simple receiver, but more resending.</p>
        <Try label="Try Go-Back-N with losses" onClick={() => onTry('lossy', 'simulate')} />
      </Section>

      <Section title="Selective Repeat">
        <p>The receiver keeps out-of-order packets in a buffer. After a loss, the sender resends only the lost packet.</p>
        <p>Less resending, but the receiver needs a buffer.</p>
        <Try label="Compare both with losses" onClick={() => onTry('lossy', 'compare')} />
      </Section>

      <div className="lg:col-span-2">
        <Section title="Key differences">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-outline-variant">
                <td />
                <th className="py-1.5 pr-3 font-semibold text-primary">Go-Back-N</th>
                <th className="py-1.5 font-semibold text-secondary">Selective Repeat</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map(([k, g, s]) => (
                <tr key={k} className="border-b border-outline-variant align-top last:border-0">
                  <th className="py-1.5 pr-3 font-semibold">{k}</th>
                  <td className="py-1.5 pr-3">{g}</td>
                  <td className="py-1.5">{s}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>

      <div className="lg:col-span-2">
        <Section title="Viva questions">
          <dl className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
            {VIVA.map(([q, a]) => (
              <div key={q} className="flex flex-col gap-1">
                <dt className="font-semibold">{q}</dt>
                <dd className="text-on-surface-variant">{a}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>

      <div className="lg:col-span-2">
        <Section title="Group members">
          <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-3">
            {MEMBERS.map(([name, roll]) => (
              <li key={roll} className="flex flex-col">
                <span className="font-semibold">{name}</span>
                <span className="font-mono text-mono-md text-on-surface-variant">{roll}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </article>
  )
}
