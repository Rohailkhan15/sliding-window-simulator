# Sliding Window Simulator

An interactive simulator comparing **Go-Back-N** and **Selective Repeat** under packet loss, showing flow
control and error control. Computer Networks course project.

Group: Ishmal Khalid (F25607207), Rohail Khan Shinwari (F25607214), Muhammad Musa (F25607234).

## Run it

Double-click **`release/SlidingWindowSimulator.html`**. It is one self-contained file: no server, no
install, no internet.

Keys: `Space` play/pause · `→` step one tick · `E` run to end · `R` reset.

## What's inside

| Tab          | Shows                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------- |
| **Simulate** | One protocol: sender and receiver windows, the channel in 3D or 2D, a space-time diagram, live measurements and an event trace |
| **Compare**  | Both protocols on one clock and one loss schedule, with a scoreboard                           |
| **Analysis** | Efficiency, completion time and utilisation as data loss rises, and efficiency under ACK loss  |
| **Concepts** | Written explanations for the viva, each linked to a scenario that demonstrates it              |

The demo script, with exact tick numbers, is in [`docs/DEMO.md`](docs/DEMO.md). The full brief is in
[`docs/SPEC.md`](docs/SPEC.md).

## Develop

```bash
npm install
npm run dev       # dev server on http://localhost:5173
npm run check     # 28 engine checks, no browser needed
npm run build     # single-file build to dist/index.html
npm run package   # check + build + copy to release/SlidingWindowSimulator.html
```

## Layout

- `src/engine/`: the protocol engine (Go-Back-N, Selective Repeat, deterministic lossy channel). No
  dependencies, no DOM. Verified by `checks/verify.ts`. **Do not modify** (see `CLAUDE.md`).
- `src/sim/`: the floating clock that drives the engine, keyboard controls, scenario presets, the ACK-loss sweep.
- `src/views/`: the panels, including `channel3d/` (React Three Fiber).
- `src/ui/`: shared controls, the line chart, the colour palette.

Every visual is derived from `(snapshot, clock)`, so pausing and stepping always show the exact state.

Built with Vite, React, TypeScript, Tailwind CSS, Motion and React Three Fiber.
