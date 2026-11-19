import { describe, expect, it } from "vitest"

import { formatChange, formatNumber, parseNumber } from "./format.ts"

describe("formatNumber", () => {
  it("prints two decimals with a true minus, and never −0", () => {
    expect(formatNumber(2)).toBe("2.00")
    expect(formatNumber(-1.5)).toBe("−1.50")
    expect(formatNumber(-0.001)).toBe("0.00")
  })
})

describe("formatChange", () => {
  it("signs a change either way, and leaves one that rounds to 0 unsigned", () => {
    expect(formatChange(1.25)).toBe("+1.25")
    expect(formatChange(-0.5)).toBe("−0.50")
    expect(formatChange(0.001)).toBe("0.00")
  })
})

describe("parseNumber", () => {
  it("reads a number typed with either minus", () => {
    expect(parseNumber(" 1.5 ")).toBe(1.5)
    expect(parseNumber("−2")).toBe(-2)
    expect(parseNumber("-.25")).toBe(-0.25)
    expect(parseNumber("1e2")).toBe(100)
  })

  it("refuses anything else", () => {
    for (const text of ["", "abc", "1.0.4", "0x10", "Infinity", "1e400"]) {
      expect(parseNumber(text)).toBeNull()
    }
  })
})
