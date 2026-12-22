/**
 * The design tokens SVG and WebGL need as raw values. They repeat the @theme
 * block in index.css, so the DOM, the diagrams and the 3D channel never disagree.
 */
export const C = {
  // Meaning-carrying colours (SPEC section 8). Never used for chrome.
  data: '#1d4ed8', // DATA in flight
  ack: '#15803d', // ACK / acknowledged / delivered
  retx: '#b45309', // retransmission
  lost: '#b91c1c', // lost / discarded
  ink: '#0d1e23',
  muted: '#39494f',
  line: '#dfedf1',
  axis: '#a9bfc6',
  // The two windows: teal belongs to the sender, navy to the receiver.
  sender: '#0b4654',
  receiver: '#1e3a5f',
  // Light faces for the two endpoints, so timers and labels stay readable on them.
  senderFace: '#9fd3e0',
  receiverFace: '#b9c9ea',
  // Protocol identity as chart lines. The design's own pair (#0b4654 and
  // #1e3a5f) measures ΔE 4.9, indistinguishable on a projector, so GBN takes a
  // brighter teal of the same family here (ΔE 25, colour-blind safe).
  gbn: '#0e8ca3',
  sr: '#1e3a5f',
} as const
