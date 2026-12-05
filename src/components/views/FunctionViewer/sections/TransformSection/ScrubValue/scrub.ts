import type { ScrubMode } from "../../../state/state.ts"

export type { ScrubMode }

export const SHIFT_PER_PX = 0.02
export const SCALE_PER_PX = 0.002

const LINE_PX = 16
const WHEEL_PX = 15

const roundTo = (v: number, step: number): number => {
  const rounded = Number((Math.round(v / step) * step).toFixed(6))
  return rounded === 0 ? 0 : rounded
}

export const scrubMode = (keys: { ctrlKey: boolean; metaKey: boolean }): ScrubMode =>
  keys.ctrlKey || keys.metaKey ? "snap" : "coarse"

export const scrubbed = (from: number, dx: number, isScale: boolean, mode: ScrubMode): number => {
  const step = mode === "snap" ? (isScale ? 0.25 : 1) : 0.01
  const raw = isScale ? from * (1 + SCALE_PER_PX) ** dx : from + dx * SHIFT_PER_PX
  const snapped = roundTo(raw, step)
  if (isScale && snapped === 0) {
    return (from < 0 ? -1 : 1) * step
  }
  return snapped
}

export const nudged = (value: number, isScale: boolean, delta: number): number => {
  if (!isScale) {
    return roundTo(value + delta, 0.001)
  }
  const sign = value < 0 ? -1 : 1
  const mag = Math.abs(value)
  const floor = Math.min(mag, 0.01)
  return roundTo(sign * Math.max(floor, mag + delta), 0.001)
}

export const wheelDx = (e: WheelEvent): number => {
  const dy = e.deltaMode === 1 ? e.deltaY * LINE_PX : e.deltaY
  return (-dy / 100) * WHEEL_PX
}
