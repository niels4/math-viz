import { describe, expect, it } from "vitest"

import { rulerMarks } from "./rulerMarks.ts"

describe("rulerMarks", () => {
  it("lays out linear shift marks for k = 0 on a 312 px tape", () => {
    const marks = rulerMarks(0, 312, false)
    const major = marks.filter((m) => m.kind === "major")
    const mid = marks.filter((m) => m.kind === "mid")
    const minor = marks.filter((m) => m.kind === "minor")

    expect(major.map((m) => m.label)).toEqual(["−3", "−2", "−1", "0", "1", "2", "3"])
    expect(major.map((m) => Math.round(m.x))).toEqual([6, 56, 106, 156, 206, 256, 306])
    expect(mid).toHaveLength(6)
    expect(minor).toHaveLength(50)
  })

  it("lays out linear shift marks for k = -2.20 on a 312 px tape", () => {
    const marks = rulerMarks(-2.2, 312, false)
    const major = marks.filter((m) => m.kind === "major")
    const mid = marks.filter((m) => m.kind === "mid")
    const minor = marks.filter((m) => m.kind === "minor")

    expect(major.map((m) => m.label)).toEqual(["−5", "−4", "−3", "−2", "−1", "0"])
    expect(major.map((m) => Math.round(m.x))).toEqual([16, 66, 116, 166, 216, 266])
    expect(mid).toHaveLength(6)
    expect(minor).toHaveLength(51)
  })

  it("lays out log scale marks for a = 1, 2, 0.01, and 100 on a 312 px tape", () => {
    const atOne = rulerMarks(1, 312, true)
    const majorOne = atOne.filter((m) => m.kind === "major")
    expect(majorOne.map((m) => m.label)).toEqual(["0.8", "1", "1.2"])
    expect(majorOne.map((m) => Number(m.x.toFixed(2)))).toEqual([44.32, 156, 247.25])
    expect(atOne.filter((m) => m.kind === "mid")).toHaveLength(10)
    expect(atOne.filter((m) => m.kind === "minor")).toHaveLength(50)

    const atTwo = rulerMarks(2, 312, true)
    const majorTwo = atTwo.filter((m) => m.kind === "major")
    expect(majorTwo.map((m) => m.label)).toEqual(["1.5", "2", "2.5"])
    expect(majorTwo.map((m) => Number(m.x.toFixed(2)))).toEqual([12.02, 156, 267.68])
    expect(atTwo.filter((m) => m.kind === "mid")).toHaveLength(10)
    expect(atTwo.filter((m) => m.kind === "minor")).toHaveLength(50)

    const atSmall = rulerMarks(0.01, 312, true)
    expect(atSmall.filter((m) => m.kind === "major").map((m) => m.label)).toEqual(["0.008", "0.01", "0.012"])

    const atLarge = rulerMarks(100, 312, true)
    expect(atLarge.filter((m) => m.kind === "major").map((m) => m.label)).toEqual(["80", "100", "120"])
  })

  it("uses absolute magnitude for negative scale values", () => {
    const pos = rulerMarks(2, 312, true)
    const neg = rulerMarks(-2, 312, true)
    expect(neg).toEqual(pos)
  })

  it("returns empty marks for non-positive width or zero scale", () => {
    expect(rulerMarks(0, 0, false)).toEqual([])
    expect(rulerMarks(0, -10, false)).toEqual([])
    expect(rulerMarks(0, 312, true)).toEqual([])
  })

  it("computes marks for a 156 px upright tape", () => {
    const marks = rulerMarks(-1.8, 156, false)
    const major = marks.filter((m) => m.kind === "major")
    expect(major.map((m) => m.label)).toEqual(["−3", "−2", "−1"])
    expect(major.every((m) => m.x >= 0 && m.x <= 156)).toBe(true)
  })
})
