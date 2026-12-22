import { useEffect, useState, type ReactNode } from 'react'
import type { Tab } from '../ui/Tabs'
import { Icon } from '../ui/icons'

/**
 * Written explanations for the viva. Each student is examined individually,
 * so every section ends with something to try in the simulator: the claim
 * and the evidence sit one click apart.
 */

interface ConceptsViewProps {
  onTry: (scenarioId: string, tab: Tab) => void
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  // Titles carry their number ("3. Error control"); it becomes the chip,
  // because the sections really are a reading order.
  const [num, text] = title.split(/\.\s+(.*)/)
  return (
    <section id={id} className="card flex scroll-mt-24 flex-col gap-4 p-6">
      <h2 className="flex items-center gap-3 font-display text-headline-lg">
        <span aria-hidden className="rounded-sm border border-primary/20 bg-primary/10 px-2.5 py-1 font-mono text-mono-md font-bold tracking-normal text-primary">
          {num.padStart(2, '0')}
        </span>
        {text}
      </h2>
      <div className="flex flex-col gap-4 text-[17px] leading-[26px] text-pretty [&_b]:font-semibold">{children}</div>
    </section>
  )
}

function Try({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 self-start rounded bg-primary px-4 py-2.5 text-label-lg text-white transition-colors hover:bg-primary-container"
    >
      <Icon name="play" />
      {label}
    </button>
  )
}

function Formula({ children }: { children: ReactNode }) {
  return <div className="rounded border border-primary bg-primary-container p-4 font-mono text-[16px] font-semibold text-white">{children}</div>
}

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-sm bg-surface-high px-1.5 py-0.5 font-mono text-[15px] font-semibold">{children}</code>
}

const TOC = [
  ['why', 'Why a window at all'],
  ['flow', 'Flow control'],
  ['error', 'Error control'],
  ['gbn', 'Go-Back-N'],
  ['sr', 'Selective Repeat'],
  ['side', 'Side by side'],
  ['ack', 'When GBN wins'],
  ['measure', 'Efficiency ≠ utilisation'],
  ['model', 'How the simulator models it'],
  ['viva', 'Likely viva questions'],
] as const

const COMPARE_ROWS: [string, string, string][] = [
  ['Receiver window', '1: accepts only the next expected packet', 'N: buffers anything inside its window'],
  ['Out-of-order frame', 'Discarded, even if intact', 'Buffered until the gap is filled'],
  ['Acknowledgement', 'Cumulative: "everything up to n"', 'Individual: "this packet, n"'],
  ['Timers', 'One, on the oldest unACKed packet', 'One per outstanding packet'],
  ['On timeout', 'Resend the whole outstanding window', 'Resend only the packet that timed out'],
  ['Max window, m-bit seq. numbers', '2ᵐ − 1', '2ᵐ⁻¹'],
  ['Receiver cost', 'Trivial: no buffer', 'Buffer of N frames, reordering logic'],
  ['Best when', 'Losses are rare, or ACKs are the ones lost', 'Data loss is common, or the pipe is long'],
]

const VIVA: [string, ReactNode][] = [
  [
    'Why can\u2019t the SR window be bigger than half the sequence space?',
    <>
      If it were, the receiver could not tell a <b>retransmission of an old frame</b> from a <b>new frame</b> with the same number. With 2ᵐ⁻¹ the
      old and new windows never overlap. GBN gets away with 2ᵐ − 1 because its receiver window is 1.
    </>,
  ],
  [
    'Why does GBN throw away frames that arrived intact?',
    <>Its receiver has no buffer. Accepting only the next expected packet is what lets a single cumulative ACK and a single timer work.</>,
  ],
  [
    'Is the comparison fair? Both protocols get different random losses, surely?',
    <>
      No. Loss is a <b>hash of (seed, kind, seq, attempt)</b>, not a random stream, so the first transmission of packet 5 dies for both or for
      neither. The Compare tab lists the destroyed sequence numbers side by side.
    </>,
  ],
  [
    'What does N / (1 + 2a) actually mean?',
    <>
      A frame takes 1 tick to put on the wire and <i>a</i> ticks to travel. The first ACK can only return after 1 + 2a. In that time the
      sender may push at most N frames, so the link is busy N out of every 1 + 2a ticks. Make N ≥ 1 + 2a and the link never idles.
    </>,
  ],
  [
    'Why is there one timer in GBN but N in SR?',
    <>GBN always resends from the oldest unACKed packet, so only that one\u2019s deadline matters. SR resends packets independently, so each needs its own deadline.</>,
  ],
  [
    'When would you choose GBN in practice?',
    <>When the receiver must be cheap, when loss is rare, or when the reverse path is the lossy one. Cumulative ACKs are also why TCP\u2019s basic acknowledgement scheme looks like GBN\u2019s.</>,
  ],
]

/** Which section is being read: the topmost one whose heading has scrolled into the upper part of the view. */
function useReadingSection(ids: readonly string[]): string {
  const [current, setCurrent] = useState<string>(ids[0])
  useEffect(() => {
    const seen = new Map<string, boolean>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting)
        const first = ids.find((id) => seen.get(id))
        if (first) setCurrent(first)
      },
      { rootMargin: '-96px 0px -55% 0px' },
    )
    for (const id of ids) {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [ids])
  return current
}

const TOC_IDS = TOC.map(([id]) => id)

export function ConceptsView({ onTry }: ConceptsViewProps) {
  const reading = useReadingSection(TOC_IDS)
  return (
    <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[16.25rem_minmax(0,1fr)]">
      <nav aria-label="Contents" className="card flex flex-col gap-1.5 self-start p-4 lg:sticky lg:top-[5.25rem]">
        <h2 className="border-b border-outline-variant pb-2 text-label-sm tracking-wider text-on-surface-variant uppercase">Contents</h2>
        <ol className="flex flex-col gap-1">
          {TOC.map(([id, label], i) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={reading === id ? 'location' : undefined}
                className={`flex gap-2 rounded px-3 py-1.5 text-label-lg transition-colors ${
                  reading === id ? 'bg-primary text-white' : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <span className="w-4 shrink-0 text-right">{i + 1}</span>
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <article className="flex max-w-3xl min-w-0 flex-col gap-6">
        <Section id="why" title="1. Why a window at all">
          <p>
            The simplest reliable protocol, <b>stop-and-wait</b>, sends one frame and waits for its ACK. On a link where the round trip is long
            compared with the time to transmit a frame, the sender spends almost all its time idle.
          </p>
          <p>
            Let <i>a</i> = propagation delay ÷ transmission time. Stop-and-wait keeps the link busy for 1 tick in every 1 + 2a. A sliding window
            lets the sender keep up to <b>N</b> frames outstanding, so the link is busy up to N ticks in every 1 + 2a:
          </p>
          <Formula>utilisation = min(1, N / (1 + 2a))</Formula>
          <p>With the default N = 4 and a = 4 that is 4 / 9 ≈ 44.4%; stop-and-wait (N = 1) manages only 1 / 9 ≈ 11.1%.</p>
          <Try label="Watch stop-and-wait idle the link" onClick={() => onTry('stopwait', 'simulate')} />
        </Section>

        <Section id="flow" title="2. Flow control: the window">
          <p>
            <b>Flow control</b> stops the sender overrunning the receiver. The sender may have at most <b>N unacknowledged</b> packets in flight.
            Packets from <Code>base</Code> to <Code>base + N − 1</Code> may be sent; anything beyond
            waits.
          </p>
          <p>
            When the packet at <Code>base</Code> is acknowledged, the window <b>slides</b> forward and new packets become
            sendable. On the Simulate tab the teal bracket around the sender row is that window; watch it jump as ACKs (green) arrive.
          </p>
          <Try label="Clean link: the window sliding with no losses" onClick={() => onTry('clean', 'simulate')} />
        </Section>

        <Section id="error" title="3. Error control: timers and retransmission">
          <p>
            The channel can destroy any frame, DATA or ACK. The sender cannot see a loss; it only notices that an ACK has not come back. So each
            outstanding packet is guarded by a <b>timer</b>. If the timer expires first, the sender assumes the packet was lost and
            <b> retransmits</b> it (amber).
          </p>
          <p>
            The timeout must exceed the round-trip time 1 + 2a, or the sender will resend packets whose ACKs are merely still on their way. The
            two protocols agree on all of this; they differ only in <b>what happens after a loss</b>.
          </p>
        </Section>

        <Section id="gbn" title="4. Go-Back-N">
          <ul className="list-disc pl-6">
            <li>
              The <b>receiver</b> accepts only the next expected packet. Anything else is <b>discarded</b>, even if it arrived perfectly, and the
              last good ACK is repeated.
            </li>
            <li>
              ACKs are <b>cumulative</b>: ACK n means every packet up to and including n has arrived.
            </li>
            <li>
              The sender keeps <b>one timer</b>, for the oldest unacknowledged packet. When it fires, the sender <b>goes back</b> and resends
              every outstanding packet from <Code>base</Code> onwards.
            </li>
          </ul>
          <p>
            The cost: one lost frame drags its whole window with it. Every intact frame that followed it is thrown away by the receiver and sent
            again.
          </p>
          <Try label="Lossy link under Go-Back-N" onClick={() => onTry('lossy', 'simulate')} />
        </Section>

        <Section id="sr" title="5. Selective Repeat">
          <ul className="list-disc pl-6">
            <li>
              The <b>receiver</b> has its own window of N. Out-of-order packets inside it are <b>buffered</b> (dashed blue), not discarded. When
              the missing packet arrives, it and everything buffered behind it are delivered in order at once.
            </li>
            <li>
              ACKs are <b>individual</b>: ACK n confirms packet n and nothing else.
            </li>
            <li>
              The sender keeps <b>a timer per packet</b>, and on a timeout resends <b>only that packet</b>.
            </li>
          </ul>
          <p>
            The cost moves to the receiver, which needs buffer space and reordering logic, and to the sequence-number space: the window can be at
            most half of it (see question 1 below).
          </p>
          <Try label="Same lossy link, both protocols side by side" onClick={() => onTry('lossy', 'compare')} />
        </Section>

        <Section id="side" title="6. Side by side">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-base">
              <thead>
                <tr className="border-b-2 border-outline-variant text-label-lg">
                  <th className="py-1.5 pr-3 font-semibold" />
                  <th className="py-1.5 pr-3 font-semibold">
                    <span className="mr-1.5 inline-block h-3 w-3 rounded-full bg-primary align-middle" />
                    Go-Back-N
                  </th>
                  <th className="py-1.5 font-semibold">
                    <span className="mr-1.5 inline-block h-3 w-3 rounded-full bg-secondary align-middle" />
                    Selective Repeat
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map(([k, g, s]) => (
                  <tr key={k} className="border-b border-outline-variant align-top">
                    <th className="py-2 pr-3 font-semibold">{k}</th>
                    <td className="py-1.5 pr-3">{g}</td>
                    <td className="py-1.5">{s}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="ack" title="7. The result that goes the other way">
          <p>
            &ldquo;Selective Repeat is better&rdquo; is only true under <b>data</b> loss. Under <b>ACK</b> loss, Go-Back-N holds up better.
          </p>
          <p>
            A cumulative ACK <b>repairs itself</b>: if ACK 4 is destroyed but ACK 5 gets through, the sender learns that everything up to 5
            arrived, 4 included. An individual ACK has no such spare. When SR loses ACK 4, packet 4&rsquo;s timer runs out and the sender resends a
            packet the receiver already has.
          </p>
          <p>
            With 30% ACK loss and no data loss, at seed 7: GBN sends 12 frames for 12 packets (100%); SR sends 16 (75%) and suffers 4 timeouts.
          </p>
          <Try label="ACKs dropping: compare both" onClick={() => onTry('acks', 'compare')} />
        </Section>

        <Section id="measure" title="8. Efficiency and utilisation are different things">
          <Formula>efficiency = packets delivered ÷ DATA frames sent</Formula>
          <p>
            <b>Efficiency</b> measures waste: how many transmissions were useful. This is what separates the protocols, because GBN&rsquo;s
            retransmitted windows count as frames sent.
          </p>
          <Formula>utilisation = time the link was busy sending ÷ elapsed time</Formula>
          <p>
            <b>Utilisation</b> measures how busy the link was, useful or not. The window size and delay decide it; the protocol barely matters.
            Under loss GBN can even look <i>more</i> utilised, because it keeps the link busy resending frames the receiver will throw away.
          </p>
          <Try label="See both curves on the Analysis tab" onClick={() => onTry('default', 'analysis')} />
        </Section>

        <Section id="model" title="9. How this simulator models it">
          <ul className="list-disc pl-6">
            <li>
              Time moves in whole <b>ticks</b>. Putting a DATA frame on the wire takes 1 tick; it then travels for the propagation delay. ACKs are
              small, so they take no transmission time.
            </li>
            <li>
              Whether a frame dies is a <b>hash of (seed, kind, seq, attempt)</b>. The same seed gives the same channel to both protocols and on
              every run, which is why the Compare tab is a fair test and why a demo can be rehearsed.
            </li>
            <li>
              A doomed frame still travels part of the way and is destroyed mid-link, so you can see where it died.
            </li>
            <li>
              Sequence numbers are not wrapped (no modulo), so the 2ᵐ limits above are theory the simulator does not need to enforce.
            </li>
            <li>
              The protocol engine is independent of the interface and is checked by 28 automated tests that run without a browser.
            </li>
          </ul>
        </Section>

        <Section id="viva" title="10. Likely viva questions">
          <dl className="flex flex-col gap-3">
            {VIVA.map(([q, a]) => (
              <div key={q} className="flex flex-col gap-1.5 rounded border border-outline-variant bg-surface-container p-4">
                <dt className="font-display text-title-md">{q}</dt>
                <dd className="text-[16px] leading-6 text-on-surface-variant">{a}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </article>
    </div>
  )
}
