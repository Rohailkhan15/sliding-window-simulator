# Demo day: rehearsal script

Every number below comes from seed 7 and the engine as committed. The loss schedule is a hash, so the same
clicks give the same run every time: rehearse it and it will happen exactly like this in front of the examiner.

---

## 1. Before the viva (on the machine you will present from)

- [ ] Copy `release/SlidingWindowSimulator.html` to the desktop **and** a USB stick.
- [ ] Double-click it. It must open with no internet and no install. Test with Wi-Fi off.
- [ ] Use Chrome or Edge, full screen with **F11**.
- [ ] Projector resolution: **1280 × 800 or higher** gives the three-column layout. At 1024 × 768 it still
      works, in two columns with more scrolling; if text is too large there, press **Ctrl −** once.
- [ ] Press **Space**, then **→** a few times: the tick counter (top right) must move.
- [ ] Watch **Play** at 2 ticks/s for ten seconds. If the 3D view stutters, click **2D** at the bottom right of the channel.
      The 2D view shows exactly the same frames and is much lighter.
- [ ] On Compare, if it stutters with two 3D views, switch to **2D** there too.
- [ ] Have a backup: the dev server (`npm run dev`) on a laptop, in case the lab machine's browser is too old.

**Keys:** `Space` play/pause · `→` or `S` step one tick · `E` run to end · `R` reset.

---

## 2. The script (about 8 minutes)

Start on **Simulate**, scenario **Default**, protocol **Go-Back-N**, tick 0.

### Part A: flow control (≈1 min)

1. Press **→** about 6 times. Point at the **sender window**: four blue cells inside the teal window box.
   *"N = 4. The sender may have four unacknowledged packets; packet 4 is grey because the window is full."*
2. Keep stepping until the first ACK arrives (≈ tick 10). The **window box slides** right.
   *"That slide is flow control: one ACK in, one new packet allowed out."*
3. Point at the stat **Link utilisation** and its theory line `N/(1+2a) = 44.4%`.

### Part B: error control in Go-Back-N (≈2 min)

4. Step to **tick 12**: DATA seq 5 is destroyed mid-channel (red ✕, "LOST").
   Tick 15: seq 6 is destroyed too.
5. Step to **tick 17**: seq 7 arrives intact, and the receiver **throws it away** (red "binned").
   *"No buffer in GBN: anything but the next expected packet is discarded."* Tick 23: same for seq 8.
6. Step to **tick 32**: the timeout banner appears. *"Timer for seq=5 expired → go back to 5, resend 5..8"*.
   Four amber packets leave together. *"One loss cost us the whole window: 7 and 8 were fine."*
7. Press **E**. GBN finishes at **tick 98** with **28 frames sent** for 12 packets: **42.9%** efficiency,
   10 intact frames discarded.

### Part C: Selective Repeat on the same channel (≈2 min)

8. Click **Compare**. Both protocols, one clock, one seed. Press **R**, then step.
9. Ticks **12 and 15**: the same packets, 5 and 6, die in both lanes. Point at **Lost on first try** in the scoreboard:
   the lists match. *"Loss is a hash of the frame's identity, so the comparison is fair."*
10. Tick **17**: GBN bins seq 7, SR **buffers** it (dashed blue). Tick 23: same for seq 8.
11. Tick **25**: SR's timer for seq 5 fires and resends **only seq 5**. Tick 26: only seq 6.
    Keep stepping to **32**: GBN resends four packets at once.
12. Press **E**. Scoreboard: SR **18 sent, 66.7%, tick 90**; GBN **28 sent, 42.9%, tick 98**.

### Part D: the result that goes the other way (≈1 min)

13. Click scenario **ACKs dropping** (30% ACK loss, no data loss). Press **E**.
    GBN: **12 sent, 100%, tick 33**. SR: **16 sent, 75%, 4 timeouts, tick 60**.
    *"A cumulative ACK repairs itself: if ACK 4 is lost, ACK 5 still covers it. SR's individual ACKs can't."*

### Part E: the analysis (≈1 min)

14. Click **Analysis**. Hover the left chart at 20%: SR **78.1%** vs GBN **60.0%**.
    Point at the bottom-right chart: under ACK loss the lines swap.
15. Point at the utilisation chart: *"Utilisation is set by the window, not the protocol. GBN even looks busier,
    because it keeps the link full of frames the receiver will bin. That's why we measure efficiency."*

### Close (≈30 s)

16. **Concepts** tab: show the differences table and the viva questions. *"The buttons load
    the scenario that proves each point."*

---

## 3. Acceptance checklist, and where each item is shown

| Requirement (SPEC §12)                           | Where                                                   |
| ------------------------------------------------ | ------------------------------------------------------- |
| All 28 engine checks pass                        | `npm run check` (also run by `npm run package`)          |
| Step mode advances exactly one tick              | `→`; the tick counter goes up by one, view is frozen    |
| Changing any parameter restarts cleanly          | Move any slider: tick returns to 0                      |
| A lost frame is unmistakably lost                | Tick 12, red ✕ with "LOST" in 3D and 2D                 |
| The sender window slides on ACK                  | Part A, step 2                                          |
| A GBN timeout resends the whole window           | Part B, tick 32                                         |
| An SR timeout resends one packet                 | Part C, ticks 25 and 26                                 |
| Compare steps both on one clock and one seed     | Part C                                                  |
| Runs offline from one HTML file                  | `release/SlidingWindowSimulator.html`, Wi-Fi off        |
| Legible on a projector                           | Check at the lab before the viva (section 1)            |

---

## 4. Who explains what

Every student is examined individually, so each should be able to cover all three, but lead with:

- **Engine and Go-Back-N:** Parts A and B; the timing model; why the loss schedule is a hash.
- **Selective Repeat and receiver buffering:** Parts C and D; why the SR window is at most half the
  sequence space.
- **Visualisation and analysis:** Part E; efficiency vs utilisation; how the UI derives every frame from
  `(snapshot, clock)` so pause and step are exact.

The Concepts tab ends with four likely questions and short answers; SPEC §14 has the longer notes.

---

## 5. If something goes wrong

| Problem                                | Do this                                                         |
| -------------------------------------- | --------------------------------------------------------------- |
| Blank page                             | Try Chrome/Edge instead; the file needs a browser from 2022+    |
| 3D area is grey or shows the 2D view   | WebGL is off on that machine; the 2D view is the fallback       |
| Animation stutters                     | Click **2D**; lower the speed; step instead of playing          |
| "Something went wrong" screen          | Click **Reload**; it starts again from the Default scenario      |
| Keys do nothing                        | Click an empty part of the page first, so it has focus           |
