/**
 * The meaning-carrying colours (SPEC section 8). SVG needs raw values, so they
 * live here rather than only as Tailwind classes; Tailwind classes elsewhere use
 * the same steps so the DOM and the SVG never disagree.
 *
 * Light theme, so deeper 600/700 steps: a projector washes out pale tones.
 */
export const C = {
  data: '#2563eb', // blue-600: DATA in flight
  dataSoft: '#dbeafe', // blue-100: buffered at the receiver (with a dashed blue edge)
  ack: '#16a34a', // green-600: ACK / acknowledged / delivered
  retx: '#d97706', // amber-600: retransmission
  lost: '#dc2626', // red-600: lost / discarded
  pending: '#cbd5e1', // slate-300: not yet sent
  ink: '#17202a', // the chrome's ink; matches --color-ink
  muted: '#56616d', // graphite
  line: '#dde1e4', // hairline
  // The brand is ink, not a hue: every hue on screen already means something
  // (frame state, or which protocol), so the chrome stays out of their way.
  brand: '#17202a',
  // Protocol identity, for charts and Compare. Deliberately none of the
  // meaning colours above; validated as a pair (CVD ΔE 21, normal ΔE 30).
  gbn: '#0d9488', // teal-600
  sr: '#7c3aed', // violet-600
} as const
