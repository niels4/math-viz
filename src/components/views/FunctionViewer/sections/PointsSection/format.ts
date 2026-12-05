import type { VisibleRange } from "#src/components/views/CartesianPlane/state"
import { formatNumber, MINUS } from "#src/util/format"

export const QUANTUM = 0.01

const SCI_THRESHOLD = 1e5
const EXACT_EPS = 1e-9

export const quantize = (v: number): number => {
  if (!Number.isFinite(v)) {
    return v
  }
  const q = Math.sign(v) * Math.round(Number((Math.abs(v) / QUANTUM).toPrecision(12))) * QUANTUM
  return q === 0 ? 0 : Number(q.toPrecision(12))
}

export type NumberParts =
  | { kind: "fixed"; text: string; exact: boolean }
  | { kind: "sci"; mantissa: string; exponent: string; exact: boolean }

export const numberParts = (v: number): NumberParts => {
  if (!Number.isFinite(v)) {
    return { kind: "fixed", text: formatNumber(v), exact: false }
  }
  const rounded = quantize(v)
  if (Math.abs(rounded) < SCI_THRESHOLD) {
    return {
      kind: "fixed",
      text: formatNumber(v),
      exact: Math.abs(v - rounded) < EXACT_EPS,
    }
  }
  const sci = v.toExponential(2)
  const [rawMantissa = "0.00", rawExponent = "+0"] = sci.split("e")
  const mantissa = rawMantissa.startsWith("-") ? MINUS + rawMantissa.slice(1) : rawMantissa
  const exponent = rawExponent.startsWith("+") ? rawExponent.slice(1) : rawExponent.replace("-", MINUS)
  return {
    kind: "sci",
    mantissa,
    exponent,
    exact: Math.abs(v - Number(sci)) < EXACT_EPS,
  }
}

export type ReadoutSlots = { x: number; y: number }

const maxChars = (lo: number, hi: number): number =>
  Math.max(formatNumber(lo).length, formatNumber(hi).length)

export const readoutSlots = (range: VisibleRange | null): ReadoutSlots | null =>
  range === null ? null : { x: maxChars(range.minX, range.maxX), y: maxChars(range.minY, range.maxY) }
