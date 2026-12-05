import { describe, expect, it } from "vitest"

import { MINUS } from "#src/util/format"

import { numberParts, QUANTUM, quantize, readoutSlots } from "./format"

describe("quantize", () => {
  it("rounds half away from zero to multiples of QUANTUM and normalizes negative zero", () => {
    expect(QUANTUM).toBe(0.01)
    expect(quantize(1.234)).toBe(1.23)
    expect(quantize(1.235)).toBe(1.24)
    expect(quantize(-0.004)).toBe(0)
    expect(Object.is(quantize(-0.004), 0)).toBe(true)
    expect(Object.is(quantize(-0), 0)).toBe(true)
    expect(quantize(-2.506)).toBe(-2.51)
    expect(quantize(2.4949)).toBe(2.49)
    expect(quantize(-0.005)).toBe(-0.01)
  })
})

describe("numberParts", () => {
  it("formats fixed values under 100000 and marks rounding exactness", () => {
    expect(numberParts(-1)).toEqual({ kind: "fixed", text: `${MINUS}1.00`, exact: true })
    expect(numberParts(1.25)).toEqual({ kind: "fixed", text: "1.25", exact: true })
    expect(numberParts(0.8414709848078965)).toEqual({ kind: "fixed", text: "0.84", exact: false })
    expect(numberParts(0.000010000000000000003)).toEqual({ kind: "fixed", text: "0.00", exact: false })
    expect(numberParts(99999.99)).toEqual({ kind: "fixed", text: "99999.99", exact: true })
    expect(numberParts(-12.345)).toEqual({ kind: "fixed", text: `${MINUS}12.35`, exact: false })
    expect(numberParts(1e-12)).toEqual({ kind: "fixed", text: "0.00", exact: true })
  })

  it("switches to scientific notation at rounded absolute value >= 100000", () => {
    expect(numberParts(800000)).toEqual({ kind: "sci", mantissa: "8.00", exponent: "5", exact: true })
    expect(numberParts(-1879080.9040000003)).toEqual({
      kind: "sci",
      mantissa: `${MINUS}1.88`,
      exponent: "6",
      exact: false,
    })
    expect(numberParts(123456)).toEqual({ kind: "sci", mantissa: "1.23", exponent: "5", exact: false })
    expect(numberParts(-1000000)).toEqual({
      kind: "sci",
      mantissa: `${MINUS}1.00`,
      exponent: "6",
      exact: true,
    })
    expect(numberParts(99999.996)).toEqual({ kind: "sci", mantissa: "1.00", exponent: "5", exact: false })
    expect(numberParts(99990000)).toEqual({ kind: "sci", mantissa: "1.00", exponent: "8", exact: false })
  })

  it("keeps non-finite numbers in fixed format", () => {
    expect(numberParts(Infinity)).toEqual({ kind: "fixed", text: "Infinity", exact: false })
    expect(numberParts(NaN)).toEqual({ kind: "fixed", text: "NaN", exact: false })
  })
})

describe("readoutSlots", () => {
  it("returns null when range is null and computes max character widths otherwise", () => {
    expect(readoutSlots(null)).toBeNull()
    expect(readoutSlots({ minX: -10.34, maxX: 10.34, minY: -7.9, maxY: 7.9 })).toEqual({ x: 6, y: 5 })
    expect(readoutSlots({ minX: -4.136, maxX: 4.136, minY: -3.16, maxY: 3.16 })).toEqual({ x: 5, y: 5 })
    expect(readoutSlots({ minX: -100.1, maxX: 106.7, minY: -199, maxY: -41 })).toEqual({ x: 7, y: 7 })
    expect(readoutSlots({ minX: 0.86, maxX: 9.14, minY: 1.34, maxY: 7.66 })).toEqual({ x: 4, y: 4 })
  })
})
