import type {
  PlotCurve,
  PlotFunction,
  PlotLine,
  PlotPoint,
} from "#src/components/views/CartesianPlane/draw/drawCartesianPlane"

import type { TransformParam } from "../state/state"

export type Transform = Record<TransformParam, number>

const isIdentity = ({ a, b, h, k }: Transform): boolean => a === 1 && b === 1 && h === 0 && k === 0

export const transformed = (g: PlotFunction, { a, b, h, k }: Transform): PlotFunction => {
  return (x: number) => a * g((x - h) / b) + k
}

export const transformCurves = (curves: readonly PlotCurve[], transform: Transform): PlotCurve[] => {
  if (isIdentity(transform)) {
    return [...curves]
  }
  const base: PlotCurve[] = curves.map((curve) => ({ ...curve, dashed: true }))
  const moved: PlotCurve[] = curves.map((curve) => ({
    ...curve,
    fn: transformed(curve.fn, transform),
  }))
  return [...base, ...moved]
}

export const unitPoint = (g: PlotFunction, u: number, { a, b, h, k }: Transform): PlotPoint => ({
  x: h + b * u,
  y: a * g(u) + k,
})

export const transformLines = (
  lit: readonly TransformParam[],
  g: PlotFunction,
  u: number,
  transform: Transform,
): PlotLine[] => {
  const { h, k } = transform
  const shift: PlotPoint = { x: h, y: k }
  const unit = unitPoint(g, u, transform)
  const corner: PlotPoint = { x: unit.x, y: k }
  const yCorner: PlotPoint = { x: h, y: unit.y }
  const lines: PlotLine[] = []

  if (lit.includes("a") || lit.includes("b")) {
    lines.push(
      { from: shift, to: corner, look: "dashed" },
      { from: corner, to: unit, look: "dashed" },
      { from: unit, to: yCorner, look: "dashed" },
      { from: yCorner, to: shift, look: "dashed" },
    )
  }
  if (lit.includes("k")) {
    lines.push({ from: { x: h, y: 0 }, to: shift, look: "arrow" })
  }
  if (lit.includes("h")) {
    lines.push({ from: { x: 0, y: k }, to: shift, look: "arrow" })
  }
  if (lit.includes("a")) {
    lines.push({ from: corner, to: unit, look: "measured" })
  }
  if (lit.includes("b")) {
    lines.push({ from: shift, to: corner, look: "measured" })
  }

  return lines
}
