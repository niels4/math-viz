import { useEffect, useMemo, useState } from "react"

import type { PlotCurve, PlotFunction } from "../draw/drawCartesianPlane"

const fadeMs = 160
const drawMs = 900
const firstFrameMs = 1000 / 60

const easeDraw = (t: number): number => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)

export const canAnimate = (): boolean =>
  typeof requestAnimationFrame === "function" &&
  (typeof window === "undefined" ||
    typeof window.matchMedia !== "function" ||
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches)

type CurveState = {
  fn: PlotFunction
  old: PlotFunction | null
  elapsed: number
}

export const usePlotCurves = (plotFunction: PlotFunction): readonly PlotCurve[] => {
  const [state, setState] = useState<CurveState>(() => ({ fn: plotFunction, old: null, elapsed: 0 }))

  if (plotFunction !== state.fn) {
    setState(
      canAnimate()
        ? { fn: plotFunction, old: state.fn, elapsed: 0 }
        : { fn: plotFunction, old: null, elapsed: 0 },
    )
  }

  const animating = state.old !== null

  useEffect(() => {
    if (!animating) {
      return
    }
    let id = 0
    let last: number | null = null
    const tick = (now: number) => {
      const dt = last === null ? firstFrameMs : Math.max(0, now - last)
      last = now
      setState((prev) => {
        const elapsed = prev.elapsed + dt
        return elapsed >= drawMs ? { fn: prev.fn, old: null, elapsed: 0 } : { ...prev, elapsed }
      })
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [animating])

  return useMemo(() => {
    if (state.old === null) {
      return [{ fn: state.fn, alpha: 1, drawTo: 1 }]
    }
    const oldAlpha = Math.max(0, 1 - state.elapsed / fadeMs)
    const drawTo = easeDraw(Math.min(1, state.elapsed / drawMs))
    const curves: PlotCurve[] = []
    if (oldAlpha > 0) {
      curves.push({ fn: state.old, alpha: oldAlpha, drawTo: 1 })
    }
    curves.push({ fn: state.fn, alpha: 1, drawTo })
    return curves
  }, [state])
}
