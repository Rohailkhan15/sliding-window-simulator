/**
 * Shared types for the sliding-window protocol simulation.
 *
 * The engine is deliberately free of any React / DOM code so that it can be
 * run head-less (unit tests, the efficiency sweep in analysis.ts) and so that
 * the protocol logic can be read and explained on its own.
 */

export type Protocol = 'GBN' | 'SR'

export interface SimConfig {
  protocol: Protocol
  /** How many data packets the sender has to deliver. */
  totalPackets: number
  /** Sender window size N. In Selective Repeat the receiver uses the same N. */
  windowSize: number
  /** Probability that a DATA frame is destroyed in the channel (0..1). */
  lossRate: number
  /** Probability that an ACK frame is destroyed in the channel (0..1). */
  ackLossRate: number
  /** One-way propagation delay, measured in ticks. */
  propagationDelay: number
  /** Retransmission timer length, in ticks. Must be > 2 * propagationDelay. */
  timeout: number
  /** Seed for the deterministic loss schedule. */
  seed: number
}

export const DEFAULT_CONFIG: SimConfig = {
  protocol: 'GBN',
  totalPackets: 12,
  windowSize: 4,
  lossRate: 0.2,
  ackLossRate: 0.05,
  propagationDelay: 4,
  timeout: 14,
  seed: 7,
}

export type FrameKind = 'DATA' | 'ACK'

/** A frame currently travelling through the channel. */
export interface Frame {
  id: number
  kind: FrameKind
  seq: number
  /** 1-based transmission attempt for this sequence number. */
  attempt: number
  isRetransmission: boolean
  departTime: number
  arriveTime: number
  /** Decided up-front by the deterministic loss schedule. */
  lost: boolean
  /** Where along the path it dies, 0..1. Used by the UI for the fade-out. */
  lossPoint: number
}

export type SenderState = 'pending' | 'inflight' | 'acked'

/** One slot of the sender's buffer. */
export interface SenderSlot {
  seq: number
  state: SenderState
  attempts: number
  /** Tick at which this slot's retransmission timer expires, or null. */
  timerExpiry: number | null
  timerStart: number | null
}

export type ReceiverState = 'none' | 'buffered' | 'delivered' | 'discarded'

/** One slot of the receiver's buffer. */
export interface ReceiverSlot {
  seq: number
  state: ReceiverState
}

export interface SimStats {
  /** Every DATA transmission, first attempts and retransmissions together. */
  dataSent: number
  retransmissions: number
  dataLost: number
  acksSent: number
  acksLost: number
  timeouts: number
  /** Packets handed up to the application layer, in order. */
  delivered: number
  /** Out-of-order frames thrown away by a Go-Back-N receiver. */
  discarded: number
  /** Tick at which every packet had been acknowledged. */
  finishTime: number | null
}

export type EventTone = 'info' | 'good' | 'warn' | 'bad'

export interface SimEvent {
  id: number
  time: number
  side: 'sender' | 'receiver' | 'channel'
  label: string
  text: string
  tone: EventTone
}

/** An immutable view of the simulation, handed to React for rendering. */
export interface SimSnapshot {
  protocol: Protocol
  time: number
  frames: Frame[]
  /** Every frame ever transmitted, for the space-time diagram. */
  history: Frame[]
  sender: SenderSlot[]
  receiver: ReceiverSlot[]
  /** Oldest unacknowledged sequence number (sender window lower edge). */
  base: number
  /** Next sequence number the sender will use. */
  nextSeq: number
  /** Receiver window lower edge. In GBN this is simply the next expected seq. */
  rcvBase: number
  stats: SimStats
  events: SimEvent[]
  finished: boolean
}

/**
 * Transmission efficiency: useful packets delivered divided by the number of
 * data frames the sender actually put on the wire. 1.0 means nothing was
 * wasted. Note this is NOT the same quantity as link utilisation, N / (1 + 2a);
 * see `utilisation` below.
 */
export function efficiency(stats: SimStats): number {
  if (stats.dataSent === 0) return 0
  return stats.delivered / stats.dataSent
}

/**
 * Link utilisation: the fraction of elapsed time the sender's link was busy
 * clocking out frames. This is the quantity the textbook ceiling N / (1 + 2a)
 * refers to.
 */
export function utilisation(stats: SimStats, elapsed: number): number {
  if (elapsed <= 0) return 0
  return Math.min(1, stats.dataSent / elapsed)
}

export function throughput(stats: SimStats): number {
  if (!stats.finishTime) return 0
  return stats.delivered / stats.finishTime
}
