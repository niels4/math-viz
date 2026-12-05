import { MINUS } from "#src/util/format.ts"

import { SCALE_PER_PX, SHIFT_PER_PX } from "./scrub.ts"

export type RulerMarkKind = "minor" | "mid" | "major"

export type RulerMark = {
  x: number
  kind: RulerMarkKind
  label?: string
}

const TICK_GAP = 3.5
const LABEL_GAP = 38
const PX_PER_E = 1 / Math.log1p(SCALE_PER_PX)

const niceStep = (min: number): number => {
  const pow = 10 ** Math.floor(Math.log10(min))
  for (const mult of [1, 2, 5, 10]) {
    if (mult * pow >= min) {
      return mult * pow
    }
  }
  return 10 * pow
}

export const rulerMarks = (value: number, width: number, isScale: boolean): RulerMark[] => {
  if (width <= 0) {
    return []
  }
  const c = width / 2
  let lo: number
  let hi: number
  let pxPerUnit: number
  let toX: (u: number) => number

  if (isScale) {
    const size = Math.abs(value)
    if (size <= 0) {
      return []
    }
    lo = size * Math.exp(-c / PX_PER_E)
    hi = size * Math.exp(c / PX_PER_E)
    pxPerUnit = PX_PER_E / hi
    toX = (u: number) => c + PX_PER_E * Math.log(u / size)
  } else {
    pxPerUnit = 1 / SHIFT_PER_PX
    lo = value - c * SHIFT_PER_PX
    hi = value + c * SHIFT_PER_PX
    toX = (u: number) => c + (u - value) / SHIFT_PER_PX
  }

  const step = niceStep(TICK_GAP / pxPerUnit)
  const labelStep = niceStep(LABEL_GAP / pxPerUnit)
  const decimals = Math.max(0, -Math.floor(Math.log10(labelStep)))

  const start = Math.ceil(lo / step)
  const end = Math.floor(hi / step)
  const marks: RulerMark[] = []

  for (let n = start; n <= end; n++) {
    const u = n * step
    if (isScale && u <= 0) {
      continue
    }
    const x = toX(u)
    if (x < 0 || x > width) {
      continue
    }
    const ratio = u / labelStep
    if (Math.abs(ratio - Math.round(ratio)) < 1e-6) {
      const label = String(Number(u.toFixed(decimals))).replace("-", MINUS)
      marks.push({ x, kind: "major", label })
    } else if (n % 5 === 0) {
      marks.push({ x, kind: "mid" })
    } else {
      marks.push({ x, kind: "minor" })
    }
  }

  return marks
}
