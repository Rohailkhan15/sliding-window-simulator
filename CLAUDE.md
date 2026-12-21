# Sliding Window Simulator

A Computer Networks course project: an interactive simulator comparing
**Go-Back-N** and **Selective Repeat** under packet loss, demonstrating flow
control and error control.

Group: Ishmal Khalid (F25607207), Rohail Khan Shinwari (F25607214),
Muhammad Musa (F25607234).

The full brief is in `docs/SPEC.md`. Read it before building a feature.

## The one rule

**`src/engine/` is finished and verified. Do not modify it.**

It is ~630 lines of dependency-free TypeScript implementing both protocols, and
it passes 28 correctness checks. The UI is being rebuilt around it; the engine
is not. If something seems to need an engine change, say so and stop rather
than editing it.

If you do change it, `npm run check` must still report 28 passes and 0 failures.

## Architecture

- `src/engine/` — protocol logic. No React, no DOM, no dependencies.
  - `types.ts` — types, `DEFAULT_CONFIG`, `efficiency()`, `utilisation()`
  - `engine.ts` — the `Simulation` class
  - `analysis.ts` — head-less sweep across loss rates
- `checks/verify.ts` — 28 engine checks, run without a browser
- `src/` (everything else) — the interface

The engine advances in whole ticks. The UI keeps its own floating-point clock
and interpolates between ticks:

```ts
clock += deltaSeconds * ticksPerSecond
while (sim.time < Math.floor(clock)) sim.step()
```

Every visual must be derivable from `(snapshot, clockTime)`. Never hold
animation state the engine does not own — step mode and pause depend on this.

## Commands

```bash
npm run dev      # dev server
npm run build    # single-file production build
npm run check    # 28 engine checks — run after touching anything in src/engine/
```

## Constraints

- **Step mode is mandatory.** The examiner steps one tick at a time during the viva.
- **Must run offline from a single HTML file** (`vite-plugin-singlefile`). No
  `npm install` on the demo machine.
- **Legible on a projector.** It has to teach, not just look good.
- Colours carry meaning: green = acknowledged, amber = retransmission,
  red = lost, blue = data, grey = not yet sent. Do not repurpose them. The brand
  colour must not be red or orange — it would read as an alarm on every heading.

## Conventions

- TypeScript throughout, no `any`.
- Comments explain *why*, not *what*.
- Keep the engine's public API stable: `new Simulation(config)`, `.step()`,
  `.runToCompletion()`, `.snapshot()`, `.finished`.
