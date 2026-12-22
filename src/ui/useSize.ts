import { useLayoutEffect, useRef, useState } from 'react'

/**
 * The live inner size of an element. Diagrams use it to fill a card whose
 * height is set by its row, instead of leaving a gap or stretching their text.
 * Whatever is drawn must be positioned absolutely, or it would hold the card open.
 */
export function useSize<T extends HTMLElement>(initial: { w: number; h: number }) {
  const ref = useRef<T>(null)
  const [size, setSize] = useState(initial)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }))
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}
