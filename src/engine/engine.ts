import type {
  Frame,
  ReceiverSlot,
  SenderSlot,
  SimConfig,
  SimEvent,
  SimSnapshot,
  SimStats,
  EventTone,
} from './types'

/**
 * Deterministic hash -> float in [0, 1).
 *
 * The loss schedule is a pure function of (seed, frame kind, sequence number,
 * attempt number) rather than a running random generator. That matters: it
 * means Go-Back-N and Selective Repeat, given the same seed, lose *exactly the
 * same frames* on their first attempts. Without this the two protocols would
 * each consume the generator at a different rate and the comparison would be
 * two different random experiments instead of one controlled one.
 */
function hash01(...nums: number[]): number {
  let h = 2166136261 >>> 0
  for (const n of nums) {
    h ^= n >>> 0
    h = Math.imul(h, 16777619) >>> 0
    h ^= h >>> 13
    h = Math.imul(h, 2654435761) >>> 0
  }
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

const MAX_TICKS = 20000

/**
 * How long a frame takes to be clocked onto the link, in ticks.
 *
 * Making this non-zero matters. A sender with a window of N cannot put all N
 * frames on the wire at the same instant; it transmits them back to back. That
 * is what produces the familiar staircase in a space-time diagram, and it is
 * what makes link utilisation N / (1 + 2a) a measurable quantity here rather
 * than just a formula in a textbook.
 */
const TX_TIME = 1

/**
 * Acknowledgements are tiny compared with a data frame, so the standard
 * textbook treatment gives them a transmission time of zero. Keeping that
 * assumption here means the measured link utilisation lands exactly on
 * N / (1 + 2a) instead of near it, which makes the model checkable.
 */
const ACK_TX_TIME = 0

export class Simulation {
  readonly config: SimConfig
  time = 0

  frames: Frame[] = []
  /** Every frame ever transmitted, kept so the space-time diagram can be drawn. */
  history: Frame[] = []
  sender: SenderSlot[] = []
  receiver: ReceiverSlot[] = []

  base = 0
  nextSeq = 0
  rcvBase = 0

  stats: SimStats = {
    dataSent: 0,
    retransmissions: 0,
    dataLost: 0,
    acksSent: 0,
    acksLost: 0,
    timeouts: 0,
    delivered: 0,
    discarded: 0,
    finishTime: null,
  }

  events: SimEvent[] = []

  private frameId = 0
  private eventId = 0
  /** The forward link carries one data frame at a time. */
  private senderBusyUntil = 0
  /** How many times the receiver has already ACKed a given sequence number. */
  private receiverAckAttempts = new Map<number, number>()
  /** Loss events are logged when the frame reaches its death point. */
  private lossLogged = new Set<number>()

  constructor(config: SimConfig) {
    this.config = { ...config }
    for (let i = 0; i < config.totalPackets; i++) {
      this.sender.push({ seq: i, state: 'pending', attempts: 0, timerExpiry: null, timerStart: null })
      this.receiver.push({ seq: i, state: 'none' })
    }
    this.log('sender', 'START', `Ready to send ${config.totalPackets} packets, window size N = ${config.windowSize}`, 'info')
    // Fill the window at t = 0 so the very first frame is already moving.
    this.sendWindow()
  }

  // ---------------------------------------------------------------- helpers

  private log(side: SimEvent['side'], label: string, text: string, tone: EventTone) {
    this.events.push({ id: this.eventId++, time: this.time, side, label, text, tone })
    // Keep the log bounded; the UI only ever shows the tail.
    if (this.events.length > 600) this.events.splice(0, this.events.length - 600)
  }

  get finished(): boolean {
    return this.base >= this.config.totalPackets && this.frames.length === 0
  }

  private shouldLose(kind: 'DATA' | 'ACK', seq: number, attempt: number): boolean {
    const rate = kind === 'DATA' ? this.config.lossRate : this.config.ackLossRate
    if (rate <= 0) return false
    return hash01(this.config.seed, kind === 'DATA' ? 11 : 23, seq, attempt) < rate
  }

  private transmit(kind: 'DATA' | 'ACK', seq: number, attempt: number, isRetransmission: boolean) {
    const lost = this.shouldLose(kind, seq, attempt)
    // Queue behind anything already being clocked onto the link.
    const txTime = kind === 'DATA' ? TX_TIME : ACK_TX_TIME
    const depart = kind === 'DATA' ? Math.max(this.time, this.senderBusyUntil) : this.time
    if (kind === 'DATA') this.senderBusyUntil = depart + TX_TIME

    const frame: Frame = {
      id: this.frameId++,
      kind,
      seq,
      attempt,
      isRetransmission,
      departTime: depart,
      arriveTime: depart + txTime + this.config.propagationDelay,
      lost,
      lossPoint: 0.3 + 0.4 * hash01(this.config.seed, 31, seq, attempt),
    }
    this.frames.push(frame)
    this.history.push(frame)
    if (this.history.length > 400) this.history.splice(0, this.history.length - 400)
    return frame
  }

  // ----------------------------------------------------------------- sender

  /** Send every packet the window currently permits. This *is* flow control. */
  private sendWindow() {
    const { windowSize, totalPackets } = this.config
    while (this.nextSeq < this.base + windowSize && this.nextSeq < totalPackets) {
      const slot = this.sender[this.nextSeq]
      slot.attempts += 1
      slot.state = 'inflight'
      const frame = this.transmit('DATA', slot.seq, slot.attempts, false)
      this.stats.dataSent += 1
      this.log('sender', 'SEND', `DATA seq=${slot.seq}  (window ${this.base}..${this.base + windowSize - 1})`, 'info')

      if (this.config.protocol === 'GBN') {
        // One timer for the whole window, running on the oldest unacked packet.
        if (this.sender[this.base].timerExpiry === null) this.startTimer(this.base, frame.departTime + TX_TIME)
      } else {
        // Selective Repeat gives every outstanding packet its own timer.
        this.startTimer(slot.seq, frame.departTime + TX_TIME)
      }
      this.nextSeq += 1
    }
  }

  private startTimer(seq: number, from = this.time) {
    const slot = this.sender[seq]
    if (!slot) return
    slot.timerStart = from
    slot.timerExpiry = from + this.config.timeout
  }

  private clearTimer(seq: number) {
    const slot = this.sender[seq]
    if (!slot) return
    slot.timerStart = null
    slot.timerExpiry = null
  }

  private checkTimers() {
    if (this.config.protocol === 'GBN') {
      const slot = this.sender[this.base]
      if (!slot || slot.timerExpiry === null || this.time < slot.timerExpiry) return
      this.stats.timeouts += 1
      const last = this.nextSeq - 1
      this.log(
        'sender',
        'TIMEOUT',
        `Timer for seq=${this.base} expired → go back to ${this.base}, resend ${this.base}..${last}`,
        'bad',
      )
      // Go-Back-N: retransmit the entire outstanding window.
      let firstDeparture = this.time
      for (let seq = this.base; seq < this.nextSeq; seq++) {
        const s = this.sender[seq]
        s.attempts += 1
        s.state = 'inflight'
        const frame = this.transmit('DATA', seq, s.attempts, true)
        if (seq === this.base) firstDeparture = frame.departTime
        this.stats.dataSent += 1
        this.stats.retransmissions += 1
        this.log('sender', 'RESEND', `DATA seq=${seq}  (forced retransmission)`, 'warn')
      }
      this.startTimer(this.base, firstDeparture + TX_TIME)
    } else {
      // Selective Repeat: only the packet whose own timer fired is resent.
      for (let seq = this.base; seq < this.nextSeq; seq++) {
        const s = this.sender[seq]
        if (s.state === 'acked' || s.timerExpiry === null || this.time < s.timerExpiry) continue
        this.stats.timeouts += 1
        s.attempts += 1
        s.state = 'inflight'
        const frame = this.transmit('DATA', seq, s.attempts, true)
        this.stats.dataSent += 1
        this.stats.retransmissions += 1
        this.log('sender', 'TIMEOUT', `Timer for seq=${seq} expired → resend only seq=${seq}`, 'warn')
        this.startTimer(seq, frame.departTime + TX_TIME)
      }
    }
  }

  private onAckArrival(frame: Frame) {
    const n = frame.seq
    if (this.config.protocol === 'GBN') {
      // Cumulative ACK: "everything up to and including n is safe".
      if (n < this.base) {
        this.log('sender', 'DUP-ACK', `ACK ${n} is old (base = ${this.base}) → ignored`, 'info')
        return
      }
      for (let seq = this.base; seq <= n; seq++) {
        this.sender[seq].state = 'acked'
        this.clearTimer(seq)
      }
      this.base = n + 1
      this.log('sender', 'ACK', `Cumulative ACK ${n} → window slides to base = ${this.base}`, 'good')
      if (this.base < this.nextSeq) this.startTimer(this.base)
    } else {
      // Individual ACK: this one packet, and only this one, is safe.
      const slot = this.sender[n]
      if (!slot || slot.state === 'acked') {
        this.log('sender', 'DUP-ACK', `ACK ${n} already received → ignored`, 'info')
        return
      }
      slot.state = 'acked'
      this.clearTimer(n)
      this.log('sender', 'ACK', `ACK ${n} received → seq=${n} confirmed`, 'good')
      if (n === this.base) {
        while (this.base < this.config.totalPackets && this.sender[this.base].state === 'acked') this.base += 1
        this.log('sender', 'SLIDE', `Window slides to base = ${this.base}`, 'good')
      }
    }

    if (this.base >= this.config.totalPackets && this.stats.finishTime === null) {
      this.stats.finishTime = this.time
      this.log('sender', 'DONE', `All ${this.config.totalPackets} packets acknowledged at t = ${this.time}`, 'good')
    }
  }

  // --------------------------------------------------------------- receiver

  private sendAck(seq: number) {
    const attempt = this.receiverAckAttempts.get(seq) ?? 0
    this.receiverAckAttempts.set(seq, attempt + 1)
    this.transmit('ACK', seq, attempt + 1, attempt > 0)
    this.stats.acksSent += 1
  }

  private onDataArrival(frame: Frame) {
    const { protocol, windowSize } = this.config
    const seq = frame.seq

    if (protocol === 'GBN') {
      if (seq === this.rcvBase) {
        this.receiver[seq].state = 'delivered'
        this.rcvBase += 1
        this.stats.delivered += 1
        this.log('receiver', 'ACCEPT', `seq=${seq} is in order → delivered, expecting ${this.rcvBase}`, 'good')
        this.sendAck(seq)
        this.log('receiver', 'ACK', `Cumulative ACK ${seq} sent`, 'info')
      } else {
        // The defining weakness of Go-Back-N: a perfectly good frame is binned.
        if (this.receiver[seq] && this.receiver[seq].state === 'none') this.receiver[seq].state = 'discarded'
        this.stats.discarded += 1
        this.log(
          'receiver',
          'DISCARD',
          `seq=${seq} arrived but ${this.rcvBase} was expected → thrown away (no buffer)`,
          'bad',
        )
        if (this.rcvBase > 0) {
          this.sendAck(this.rcvBase - 1)
          this.log('receiver', 'DUP-ACK', `Re-sending cumulative ACK ${this.rcvBase - 1}`, 'warn')
        }
      }
      return
    }

    // ---- Selective Repeat ----
    if (seq >= this.rcvBase && seq < this.rcvBase + windowSize) {
      this.sendAck(seq)
      if (this.receiver[seq].state === 'delivered' || this.receiver[seq].state === 'buffered') {
        this.log('receiver', 'DUPLICATE', `seq=${seq} already held → ACK ${seq} re-sent`, 'info')
        return
      }
      if (seq === this.rcvBase) {
        this.receiver[seq].state = 'delivered'
        this.rcvBase += 1
        this.stats.delivered += 1
        let promoted = 0
        while (this.rcvBase < this.config.totalPackets && this.receiver[this.rcvBase].state === 'buffered') {
          this.receiver[this.rcvBase].state = 'delivered'
          this.rcvBase += 1
          this.stats.delivered += 1
          promoted += 1
        }
        this.log(
          'receiver',
          'ACCEPT',
          promoted > 0
            ? `seq=${seq} filled the gap → it plus ${promoted} buffered packet(s) delivered, window now ${this.rcvBase}..${this.rcvBase + windowSize - 1}`
            : `seq=${seq} is in order → delivered, ACK ${seq} sent`,
          'good',
        )
      } else {
        this.receiver[seq].state = 'buffered'
        this.log('receiver', 'BUFFER', `seq=${seq} is out of order → kept in buffer, ACK ${seq} sent`, 'warn')
      }
      return
    }

    if (seq >= this.rcvBase - windowSize && seq < this.rcvBase) {
      // Already delivered. Re-ACK, otherwise the sender would resend forever.
      this.sendAck(seq)
      this.log('receiver', 'RE-ACK', `seq=${seq} was already delivered → ACK ${seq} sent again`, 'info')
      return
    }

    this.log('receiver', 'IGNORE', `seq=${seq} is outside the receive window → ignored`, 'info')
  }

  // ------------------------------------------------------------------ clock

  /** Advance the simulation by exactly one tick. */
  step() {
    if (this.finished || this.time > MAX_TICKS) return
    this.time += 1

    // 1. Move frames. Arrivals are handled before timers so that an ACK which
    //    lands on the same tick as a timeout wins, exactly as in a real stack.
    const stillFlying: Frame[] = []
    const arrived: Frame[] = []
    for (const frame of this.frames) {
      const deathTime = frame.departTime + (frame.arriveTime - frame.departTime) * frame.lossPoint
      if (frame.lost && this.time >= deathTime && !this.lossLogged.has(frame.id)) {
        this.lossLogged.add(frame.id)
        if (frame.kind === 'DATA') {
          this.stats.dataLost += 1
          const slot = this.sender[frame.seq]
          if (slot && slot.state !== 'acked') slot.state = 'inflight'
          this.log('channel', 'LOST', `DATA seq=${frame.seq} destroyed in the channel`, 'bad')
        } else {
          this.stats.acksLost += 1
          this.log('channel', 'LOST', `ACK ${frame.seq} destroyed in the channel`, 'bad')
        }
      }
      if (this.time >= frame.arriveTime) {
        if (!frame.lost) arrived.push(frame)
        continue // frame leaves the channel either way
      }
      stillFlying.push(frame)
    }
    this.frames = stillFlying

    for (const frame of arrived) {
      if (frame.kind === 'DATA') this.onDataArrival(frame)
      else this.onAckArrival(frame)
    }

    // 2. Error control: has anything been outstanding for too long?
    this.checkTimers()

    // 3. Flow control: send whatever the window now allows.
    this.sendWindow()
  }

  /** Run to completion head-less. Used by the efficiency sweep. */
  runToCompletion(limit = MAX_TICKS) {
    while (!this.finished && this.time < limit) this.step()
    return this
  }

  snapshot(): SimSnapshot {
    return {
      protocol: this.config.protocol,
      time: this.time,
      frames: this.frames.map((f) => ({ ...f })),
      history: this.history,
      sender: this.sender.map((s) => ({ ...s })),
      receiver: this.receiver.map((r) => ({ ...r })),
      base: this.base,
      nextSeq: this.nextSeq,
      rcvBase: this.rcvBase,
      stats: { ...this.stats },
      events: this.events,
      finished: this.finished,
    }
  }
}
