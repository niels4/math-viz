import { describe, expect, it } from "vitest"

import {
  formatChange,
  formatFixed,
  formatNumber,
  formatTime,
  MINUS,
  parseNumber,
  slugToLabel,
} from "./format.ts"

describe("formatNumber", () => {
  it("formats two decimals with U+2212 minus and normalizes negative zero to 0.00", () => {
    expect(MINUS).toBe("\u2212")
    expect(formatNumber(2)).toBe("2.00")
    expect(formatNumber(-1.5)).toBe(`${MINUS}1.50`)
    expect(formatNumber(-0.001)).toBe("0.00")
    expect(formatNumber(-0)).toBe("0.00")
  })
})

describe("formatChange", () => {
  it("adds a leading plus for positive non-zero values and leaves zero unsigned", () => {
    expect(formatChange(1.25)).toBe("+1.25")
    expect(formatChange(-0.5)).toBe(`${MINUS}0.50`)
    expect(formatChange(0.001)).toBe("0.00")
    expect(formatChange(0)).toBe("0.00")
  })
})

describe("parseNumber", () => {
  it("parses trimmed decimals, scientific notation, leading/trailing dots, plus sign, and U+2212", () => {
    expect(parseNumber(" 1.5 ")).toBe(1.5)
    expect(parseNumber(`${MINUS}2`)).toBe(-2)
    expect(parseNumber("-.25")).toBe(-0.25)
    expect(parseNumber("1e1")).toBe(10)
    expect(parseNumber(".5")).toBe(0.5)
    expect(parseNumber("1.")).toBe(1)
    expect(parseNumber("+2")).toBe(2)
  })

  it("rejects non-decimal formats and non-finite results", () => {
    for (const text of ["", "abc", "1.0.4", "0x10", "1,5", "Infinity", "1e400"]) {
      expect(parseNumber(text)).toBeNull()
    }
  })
})

describe("slugToLabel, formatFixed, and formatTime", () => {
  it("converts hyphenated slugs to title case labels", () => {
    expect(slugToLabel("function-viewer")).toBe("Function Viewer")
    expect(slugToLabel("arctic-ice")).toBe("Arctic Ice")
  })

  it("formats fixed precision numbers", () => {
    expect(formatFixed(3, 1.23456)).toBe("1.235")
  })

  it("formats millisecond timestamps as 24-hour time strings", () => {
    expect(formatTime(0)).toMatch(/^\d{2}:\d{2}:\d{2}$/)
  })
})
