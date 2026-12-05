import { useMemo } from "react"

import type { PlotCurve, PlotFunction } from "../draw/drawCartesianPlane"

export const canAnimate = (): boolean =>
  typeof requestAnimationFrame === "function" &&
  (typeof window === "undefined" ||
    typeof window.matchMedia !== "function" ||
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches)

export const usePlotCurves = (plotFunction: PlotFunction): readonly PlotCurve[] =>
  useMemo(() => [{ fn: plotFunction, alpha: 1, drawTo: 1 }], [plotFunction])
