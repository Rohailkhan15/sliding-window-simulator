# Sliding Window Simulator — Build Spec

A Computer Networks course project: an interactive simulator that runs
**Go-Back-N** and **Selective Repeat** over a lossy channel and shows, visually,
why they behave differently.

This document is the full brief. Give it to Claude Code and build from it.

- **Group:** Ishmal Khalid (F25607207), Rohail Khan Shinwari (F25607214), Muhammad Musa (F25607234)
- **Assessed by:** a working front end *and* an individual viva per student.

---

## 1. Read this first: what to reuse

This project already has a **finished, verified simulation engine**. It is
roughly 630 lines of plain TypeScript with **no React, no DOM, no dependencies**,
and it passes **28 correctness checks**.

**Keep the engine exactly as it is. Rebuild only the interface.**

| Part | Decision | Why |
|---|---|---|
| `src/engine/` | **Copy unchanged** | Protocol logic is subtle and already verified. Rewriting it risks silent bugs that a viva will expose. |
| `checks/verify.ts` | **Copy unchanged** | It is the proof the engine is right. Run it after any change. |
| Everything else (UI) | **Delete and rebuild** | This is the part being replaced. |

The engine was deliberately written with no UI dependencies so the front end
could be replaced without touching it. That is exactly what is happening now.

Start a **new project** and copy those two folders in. Do not try to edit the
old UI into the new one — the old UI is a static 2D layout and the new one is a
different thing. Starting the UI fresh is cleaner and faster.

---

## 2. How to use this document with Claude Code

Two files do two different jobs:

- **`CLAUDE.md`** at the repository root. Claude Code reads it at the start of
  **every** session. Keep it short: what the project is, the rule that the
  engine is frozen, the commands, the conventions. One is provided with this
  spec — put it at the root.
- **`docs/SPEC.md`** (this file). The long brief. You point Claude Code at it
  when you want it to build something: *"Read docs/SPEC.md and build Phase 2."*

Do not paste this whole document into chat each time. Keep it in the repo and
reference it by path — Claude Code can open it itself.

Suggested first session:

```
Read docs/SPEC.md and CLAUDE.md.
The engine in src/engine/ is finished and must not be changed.
Build Phase 1 only, then stop and show me.
```

Then work phase by phase (Section 11). Short, scoped sessions produce better
results than one giant request.

---

## 3. What the project has to demonstrate

The course requires two concepts to be **visible**, not merely mentioned:

**Flow control** — the sender may have at most `N` unacknowledged packets in
flight. That allowance is the window. When it is full, the sender waits. When
an acknowledgement arrives, the window slides.

**Error control** — the channel destroys frames. Every outstanding packet has a
timer. When a timer expires, the sender assumes loss and retransmits.

The two protocols differ in exactly one thing: **what happens after a loss.**

- **Go-Back-N** — receiver accepts packets only in order and discards anything
  out of order. One lost frame forces retransmission of the whole outstanding
  window.
- **Selective Repeat** — receiver buffers out-of-order frames and acknowledges
  each individually. Only the lost packet is resent.

---

## 4. Hard requirements

These are not negotiable; marks depend on them.

1. A functional, presentable front end.
2. Flow control and error control must be **visible on screen**.
3. **Step mode.** The examiner must be able to freeze the simulation and step
   one tick at a time. An animation that can only be watched is impossible to
   explain over.
4. **Runs offline on demo day**, with no `npm install` on the lab machine.
   Build to a single self-contained HTML file (see Section 12).
5. Both protocols must be comparable **on the same loss pattern** — see Section 5.4.

---

## 5. The engine — API contract

Location: `src/engine/`. Three files, no dependencies.

| File | Lines | Contains |
|---|---|---|
| `types.ts` | 149 | All shared types, `DEFAULT_CONFIG`, metric formulas |
| `engine.ts` | 411 | The `Simulation` class: both protocols, timers, channel |
| `analysis.ts` | 66 | Head-less sweep across loss rates |

### 5.1 Configuration

```ts
interface SimConfig {
  protocol: 'GBN' | 'SR'
  totalPackets: number       // how many packets to deliver
  windowSize: number         // N — the sliding window
  lossRate: number           // 0..1, probability a DATA frame dies
  ackLossRate: number        // 0..1, probability an ACK dies
  propagationDelay: number   // one-way travel time, in ticks
  timeout: number            // retransmission timer, in ticks
  seed: number               // selects the loss pattern
}

const DEFAULT_CONFIG = {
  protocol: 'GBN', totalPackets: 12, windowSize: 4, lossRate: 0.2,
  ackLossRate: 0.05, propagationDelay: 4, timeout: 14, seed: 7,
}
```

Sensible UI ranges: packets 4–24, window 1–10, loss 0–60%, delay 1–12,
timeout 2–40, seed 1–60.

### 5.2 Driving a simulation

```ts
const sim = new Simulation(config)
sim.step()               // advance exactly one tick
sim.runToCompletion()    // run to the end, head-less
sim.finished             // boolean
const snap = sim.snapshot()  // immutable view for rendering
```

The engine knows only about whole ticks. The UI should keep its own floating
point clock and interpolate between ticks so motion looks continuous. Pattern:

```ts
clock += deltaSeconds * ticksPerSecond
while (sim.time < Math.floor(clock)) sim.step()
// packet progress = (clock - frame.departTime) / (frame.arriveTime - frame.departTime)
```

### 5.3 The snapshot (what you render)

```ts
interface SimSnapshot {
  protocol: 'GBN' | 'SR'
  time: number
  frames: Frame[]          // currently in the channel
  history: Frame[]         // every frame ever sent — draws the space-time diagram
  sender: SenderSlot[]     // one per packet
  receiver: ReceiverSlot[] // one per packet
  base: number             // sender window lower edge
  nextSeq: number          // next sequence number to send
  rcvBase: number          // receiver window lower edge / next expected
  stats: SimStats
  events: SimEvent[]
  finished: boolean
}

interface Frame {
  id: number
  kind: 'DATA' | 'ACK'
  seq: number
  attempt: number           // 1-based transmission attempt
  isRetransmission: boolean
  departTime: number
  arriveTime: number
  lost: boolean             // decided up front
  lossPoint: number         // 0..1 — where along the path it dies
}

interface SenderSlot {
  seq: number
  state: 'pending' | 'inflight' | 'acked'
  attempts: number
  timerExpiry: number | null   // tick the timer fires
  timerStart: number | null
}

interface ReceiverSlot {
  seq: number
  state: 'none' | 'buffered' | 'delivered' | 'discarded'
}

interface SimStats {
  dataSent: number       // every DATA transmission, including retransmissions
  retransmissions: number
  dataLost: number
  acksSent: number
  acksLost: number
  timeouts: number
  delivered: number      // handed up to the application, in order
  discarded: number      // good frames binned by a Go-Back-N receiver
  finishTime: number | null
}

interface SimEvent {
  id: number
  time: number
  side: 'sender' | 'receiver' | 'channel'
  label: string                             // SEND, ACK, TIMEOUT, LOST, BUFFER...
  text: string
  tone: 'info' | 'good' | 'warn' | 'bad'
}
```

Metrics, from `types.ts`:

```ts
efficiency(stats)              // delivered / dataSent — useful work over total work
utilisation(stats, elapsed)    // dataSent / elapsed — how busy the link was
throughput(stats)
theoreticalUtilisation(N, a)   // N / (1 + 2a), the textbook ceiling
```

### 5.4 The deterministic loss schedule — do not change this

Whether a frame dies is a **hash of `(seed, kind, sequence number, attempt)`**,
not a running random number generator.

This matters. With a generator, the two protocols would consume random numbers
at different rates and would therefore face *different channels* — the
comparison would be two unrelated experiments. Hashing the frame's identity
means packet 5's first transmission is destroyed for both protocols or for
neither.

**Expect to be asked about this in the viva.** It is the reason the comparison
is controlled rather than coincidental.

### 5.5 Timing model

- A DATA frame occupies the link for **1 tick** while being clocked out, then
  takes `propagationDelay` ticks to travel. Serialising transmissions this way
  is what produces the staircase in a space-time diagram.
- ACKs are treated as having **negligible transmission time**, the standard
  textbook assumption.
- Because of that, measured link utilisation lands on `N / (1 + 2a)` almost
  exactly on a clean link — verified to within 0.03% on a long transfer.

### 5.6 Protocol rules as implemented

**Go-Back-N sender** — window of N, one timer on the oldest unacknowledged
packet. A cumulative `ACK n` confirms everything up to `n`, so the window jumps
past all of it. On timeout, resend from `base` to `nextSeq - 1`.

**Go-Back-N receiver** — holds one number, the next expected sequence. Anything
else is discarded, even if it arrived intact, and the last cumulative ACK is
re-sent.

**Selective Repeat sender** — window of N, a separate timer per packet. Each ACK
confirms one packet. On timeout, resend only that packet. The window slides when
the oldest packet is confirmed.

**Selective Repeat receiver** — its own window of N. Buffers anything inside it,
acknowledges every frame it accepts, and when the gap is filled delivers that
packet plus all buffered ones in order. A frame below the window is re-ACKed,
otherwise the sender would resend forever.

---

## 6. Views the interface needs

| View | Shows | Why it matters |
|---|---|---|
| **Channel** | Sender and receiver with frames travelling between them; losses visibly destroyed mid-flight | The headline animation |
| **Sender window** | One cell per packet: pending / in flight / acknowledged, with the window bracket sliding | This *is* flow control |
| **Receiver window** | delivered / buffered / discarded | This is the GBN vs SR difference |
| **Timers** | Each outstanding packet's timer draining, and the moment it expires | This *is* error control |
| **Space-time diagram** | Classic textbook diagram built from `snapshot.history` | The examiner will recognise it instantly |
| **Measurements** | efficiency, delivered, transmissions, timeouts, discarded, completion | The evidence |
| **Event trace** | Plain text log of every protocol action | Ground truth if the animation ever misleads |
| **Compare** | Both protocols side by side, same clock, same seed | The headline demonstration |
| **Analysis** | Efficiency / utilisation / time swept across loss rates via `sweepLossRate` | Ties the demo back to theory |
| **Concepts** | Written explanation of both protocols | Viva support |

Controls: play, pause, **step**, run-to-end, reset, playback speed, plus every
field in `SimConfig`. Changing a parameter should restart the run.

Scenario presets are worth keeping — they make the demo one click instead of
slider-fiddling: clean link, lossy link, stop-and-wait (N=1), long fat link
(delay 8 / window 8), ACKs dropping, brutal (50% loss).

---

## 7. The new front end

The brief is a modern, interactive interface with 3D, motion and animation.

### 7.1 Suggested stack

- **Vite + React + TypeScript** — keep; the engine is already TypeScript.
- **React Three Fiber** + **@react-three/drei** — 3D via Three.js, as React
  components. This is the standard choice and it composes with normal UI.
- **Motion** (`motion/react`) — for UI transitions, panels, counters.
- **Tailwind CSS** — styling.
- **Zustand** — if the clock and config state get unwieldy.

### 7.2 Where 3D genuinely helps, and where it hurts

Be deliberate. 3D is excellent for the **channel** — packets as objects moving
through a real volume, the link as a corridor, losses as something that visibly
breaks apart. It is actively worse for anything that must be *read*: numbers,
logs, tables, and the space-time diagram.

A good split:

- **3D:** the channel, packets in flight, loss events, the sliding window as
  physical objects.
- **2D (DOM/SVG):** stats, event log, space-time diagram, concepts, controls.

Mixing is normal — put a `<Canvas>` in the layout where the channel goes and
keep the rest as regular DOM.

### 7.3 Ideas worth building

- Packets as physical objects travelling a lit corridor; ACKs returning on a
  lower lane.
- A lost frame visibly destroyed in mid-flight rather than just fading.
- The window bracket as a 3D frame that slides with spring physics.
- Timer rings orbiting each outstanding packet, draining as the timer runs.
- A camera that can swing from side-on (space-time view) to down-the-pipe.
- A retransmission visibly re-entering the pipe, so wasted work is obvious.
- In compare mode, two corridors stacked, same clock — GBN visibly resending a
  whole window while SR sends one packet.

### 7.4 Constraints that must survive the redesign

1. **Step mode still works.** Every animation must be derivable from
   `(snapshot, clockTime)`. Never store animation state that the engine does not
   own, or stepping backwards and pausing will break.
2. **Readable from across a room** — this is shown on a projector.
3. **60fps on an average laptop.** No heavy post-processing. Test on integrated
   graphics.
4. **It still has to teach.** If a viewer cannot tell which packet was lost, the
   animation has failed, however impressive it looks.

---

## 8. Colour rules worth keeping

These are hard-won; the colours carry meaning and are not free to redecorate.

| Meaning | Colour | Note |
|---|---|---|
| ACK / delivered | green | conventional, do not change |
| Retransmission | amber | conventional |
| Lost / discarded | red | conventional |
| DATA in flight | blue | the primary |
| Buffered at receiver | lighter blue + dashed edge | a buffered frame *is* a data frame |
| Not yet sent | grey | |

Because green, amber and red are reserved for status, **the brand colour cannot
be red or orange** — it would read as an alarm on every heading. Blue or violet
are the usable choices. Dark themes want pale tones; light themes want deeper,
saturated ones (the 600/700 steps, not 300/400).

---

## 9. Build phases

Build in this order. Do not skip ahead — a 3D shell with no working clock is
hard to debug.

**Phase 1 — Skeleton.** New Vite + React + TS + Tailwind project. Copy
`src/engine/` and `checks/verify.ts` in unchanged. Add the `check` script and
confirm all 28 checks pass. No UI yet.

**Phase 2 — Clock and controls.** The simulation hook: play, pause, step,
run-to-end, reset, speed, config. Prove it works with a plain text dump of
`snapshot.time`, `base`, `nextSeq`. No styling.

**Phase 3 — 2D truth layer.** Event log, measurements, sender/receiver window
strips, space-time diagram. At this point the project is already fully
functional and demo-able. **Commit here** — this is your fallback if 3D runs
long.

**Phase 4 — 3D channel.** Replace the channel with React Three Fiber. Packets,
lanes, loss events, camera. Everything driven by `(snapshot, clockTime)`.

**Phase 5 — Motion and polish.** Transitions, window spring physics, timer
rings, scenario presets.

**Phase 6 — Compare, Analysis, Concepts.** Two protocols in lockstep; the sweep
chart; the written explanations.

**Phase 7 — Package.** Single-file build, test from `file://`, rehearse.

---

## 10. Commands

```bash
npm run dev      # development server
npm run build    # production build
npm run check    # 28 engine correctness checks — run after any engine change
```

`npm run check` needs `tsx`: `npm i -D tsx`, then
`"check": "tsx checks/verify.ts"` in `package.json`.

---

## 11. Offline build (important for demo day)

A normal Vite build loads its JavaScript as separate module files, and browsers
refuse to read those over `file://`. Opening `dist/index.html` by double-clicking
would show a blank page.

Fix: inline everything into one HTML file.

```bash
npm i -D vite-plugin-singlefile
```

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: { cssCodeSplit: false, assetsInlineLimit: 100000000 },
})
```

Then `dist/index.html` runs by double-clicking, with no server and no install.
**Test this before demo day, on the machine you will present from.**

Note: 3D assets (textures, models) may not inline. Prefer geometry generated in
code over external asset files, or accept running a local dev server.

---

## 12. Acceptance checklist

- [ ] All 28 engine checks pass
- [ ] Step mode advances exactly one tick and the view is correct when paused
- [ ] Changing any parameter restarts the run cleanly
- [ ] A lost frame is unmistakably visible as lost
- [ ] The sender window visibly slides when an ACK arrives
- [ ] A Go-Back-N timeout visibly resends the whole window
- [ ] A Selective Repeat timeout visibly resends one packet
- [ ] Compare mode steps both protocols on one clock with one seed
- [ ] The whole thing runs from a single HTML file, offline
- [ ] Legible on a projector

---

## 13. Expected results (sanity checks)

With `totalPackets: 12`, `windowSize: 4`, `propagationDelay: 4`, `timeout: 14`:

| Condition | Expected |
|---|---|
| 0% loss, both protocols | 100% efficiency, 12 transmissions, no retransmissions |
| 25% data loss | SR clearly fewer transmissions than GBN; GBN discards several intact frames; SR discards none |
| 10%+ data loss | SR ahead by roughly 19–26 percentage points of efficiency |
| Clean link, long transfer | utilisation ≈ `N / (1 + 2a)` = 4/9 ≈ 44.4% |
| ACK loss only, no data loss | **Go-Back-N wins** — see below |

---

## 14. Viva notes

Each student is marked individually, so everyone should be able to explain all
of this.

**Why the comparison is fair.** The loss schedule is a hash of the frame's
identity, not a random sequence, so both protocols meet identical channels.

**The model matches theory.** Measured link utilisation lands on `N / (1 + 2a)`
to within 0.03% on a clean link. The engine is verified by 28 head-less checks
that run without a browser.

**Efficiency and utilisation are different things.** Efficiency is useful
packets over frames sent — it separates the protocols. Utilisation is the share
of time the link was busy — window size decides it, and the protocol barely
matters. Conflating the two is a common mistake.

**The result that goes the other way.** Under *ACK* loss rather than data loss,
Go-Back-N holds up better. A cumulative acknowledgement repairs itself: if ACK 4
is destroyed, the later ACK 5 still tells the sender everything up to 5 arrived.
Selective Repeat's individual acknowledgements carry no such spare, so every
lost ACK costs a timeout and a pointless retransmission. Most groups will say
"SR is better" — being able to say when it isn't is worth real marks.

**Suggested ownership** (everyone should understand all three):
engine + Go-Back-N; Selective Repeat + receiver buffering; visualisation +
analysis.
