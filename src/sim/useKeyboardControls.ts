import { useEffect, useRef } from 'react'
import type { SimulationController } from './useSimulation'

/**
 * Space = play/pause, → or S = step, E = run to end, R = reset.
 * In the viva the examiner asks "and the next tick?"; the presenter should be
 * able to answer with one key, without hunting for a button.
 */
export function useKeyboardControls(sim: SimulationController, enabled = true) {
  // The controller object is new every render; read it through a ref so the
  // listener is attached once.
  const ref = useRef(sim)
  const on = useRef(enabled)
  useEffect(() => {
    ref.current = sim
    on.current = enabled
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Analysis and Concepts have no running simulation to drive.
      if (!on.current) return
      const t = e.target
      if (t instanceof HTMLInputElement && t.type !== 'range') return
      if (t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const s = ref.current
      if (e.code === 'Space') s.togglePlay()
      else if (e.code === 'ArrowRight' || e.key === 's') s.step()
      else if (e.key === 'e') s.runToEnd()
      else if (e.key === 'r') s.reset()
      else return
      // Also stops Space from re-clicking a focused button and → from nudging a slider.
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
