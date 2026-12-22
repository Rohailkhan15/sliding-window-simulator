import type { ReactNode } from 'react'

/**
 * Drawn inline rather than loaded as an icon font: the design's Material
 * Symbols come from Google's servers, which an offline machine cannot reach.
 */
const PATHS = {
  window: <><rect x="3" y="5" width="4" height="14" rx="1" /><rect x="10" y="5" width="4" height="14" rx="1" /><rect x="17" y="5" width="4" height="14" rx="1" /></>,
  play: <path d="M8 5v14l11-7z" />,
  pause: <path d="M6 5h4v14H6zM14 5h4v14h-4z" />,
  step: <path d="M5 5v14l9-7zM16 5h3v14h-3z" />,
  end: <path d="M3 5v14l8.5-7zM12.5 5v14l8.5-7z" />,
  reset: <path d="M17.65 6.35A8 8 0 1 0 19.73 14h-2.08A6 6 0 1 1 16.2 7.8L13 11h7V4z" />,
  arrow: <path d="M12 4l-1.4 1.4 5.6 5.6H4v2h12.2l-5.6 5.6L12 20l8-8z" />,
  layers: <path d="M12 3L2 9l10 6 10-6zM4.2 13.2L2 14.5l10 6 10-6-2.2-1.3L12 17.9z" />,
  tune: <path d="M3 17v2h6v-2zM3 5v2h10V5zm10 16v-2h8v-2h-8v-2h-2v6zM7 9v2H3v2h4v2h2V9zm14 4v-2H11v2zm-6-4h2V7h4V5h-4V3h-2z" />,
  table: <path d="M3 4h18v16H3zm2 5v3h4V9zm6 0v3h8V9zm-6 5v4h4v-4zm6 0v4h8v-4z" fillRule="evenodd" />,
  screen: <path d="M3 4h18v12h-8v2h3v2H8v-2h3v-2H3zm2 2v8h14V6z" fillRule="evenodd" />,
} satisfies Record<string, ReactNode>

export function Icon({ name, size = 18, className = '' }: { name: keyof typeof PATHS; size?: number; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={`shrink-0 ${className}`}>
      {PATHS[name]}
    </svg>
  )
}
