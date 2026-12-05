import { describe, expect, it } from "vitest"

import type { PlotCurve } from "#src/components/views/CartesianPlane/draw/drawCartesianPlane"

import { baseFunctions, unitX } from "../state/baseFunctions"
import { transformCurves, transformed, transformLines, unitPoint } from "./transformCurves"

describe("transformed", () => {
  it("evaluates a * g((x - h) / b) + k", () => {
    const fn = transformed(baseFunctions.x2, { a: 2, b: 0.5, h: 1, k: -3 })
    expect(fn(1)).toBe(-3)
    expect(fn(1.5)).toBe(-1)
    expect(fn(2)).toBe(5)
  })
})

describe("transformCurves", () => {
  it("keeps only the solid curve at identity and prepends a dashed base curve when transformed", () => {
    const input: PlotCurve[] = [{ fn: baseFunctions.x2, alpha: 1, drawTo: 1 }]

    const atIdentity = transformCurves(input, { a: 1, b: 1, h: 0, k: 0 })
    expect(atIdentity).toHaveLength(1)
    expect(atIdentity[0]?.dashed).toBeUndefined()
    expect(atIdentity[0]?.fn(2)).toBe(4)

    const shifted = transformCurves(input, { a: 2, b: 1, h: 1, k: -3 })
    expect(shifted).toHaveLength(2)
    expect(shifted[0]?.dashed).toBe(true)
    expect(shifted[0]?.fn(2)).toBe(4)
    expect(shifted[1]?.dashed).toBeUndefined()
    expect(shifted[1]?.fn(2)).toBe(-1)
  })
})

describe("unitPoint", () => {
  it("places the scale handle at (h + b * u, a * g(u) + k) for each base function", () => {
    const identity = { a: 1, b: 1, h: 0, k: 0 }
    expect(unitPoint(baseFunctions.x1, unitX.x1, identity)).toEqual({ x: 1, y: 1 })
    expect(unitPoint(baseFunctions.x2, unitX.x2, identity)).toEqual({ x: 1, y: 1 })
    expect(unitPoint(baseFunctions.x3, unitX.x3, identity)).toEqual({ x: 1, y: 1 })
    const sinUnit = unitPoint(baseFunctions.sinx, unitX.sinx, identity)
    expect(sinUnit.x).toBeCloseTo(Math.PI / 2, 6)
    expect(sinUnit.y).toBeCloseTo(1, 6)

    expect(unitPoint(baseFunctions.x2, unitX.x2, { a: 2, b: 1, h: 1, k: -3 })).toEqual({ x: 2, y: -1 })
  })
})

describe("transformLines", () => {
  const sampleTransform = { a: 2, b: 1, h: 1, k: -3 }

  it("emits arrows for h and k without a dashed box", () => {
    const lines = transformLines(["h", "k"], baseFunctions.x2, unitX.x2, sampleTransform)
    expect(lines).toEqual([
      { from: { x: 1, y: 0 }, to: { x: 1, y: -3 }, look: "arrow" },
      { from: { x: 0, y: -3 }, to: { x: 1, y: -3 }, look: "arrow" },
    ])
  })

  it("emits the dashed unit box before measured segments when a or b is lit", () => {
    const linesA = transformLines(["a"], baseFunctions.x2, unitX.x2, sampleTransform)
    expect(linesA).toEqual([
      { from: { x: 1, y: -3 }, to: { x: 2, y: -3 }, look: "dashed" },
      { from: { x: 2, y: -3 }, to: { x: 2, y: -1 }, look: "dashed" },
      { from: { x: 2, y: -1 }, to: { x: 1, y: -1 }, look: "dashed" },
      { from: { x: 1, y: -1 }, to: { x: 1, y: -3 }, look: "dashed" },
      { from: { x: 2, y: -3 }, to: { x: 2, y: -1 }, look: "measured" },
    ])

    const linesAB = transformLines(["a", "b"], baseFunctions.x2, unitX.x2, sampleTransform)
    expect(linesAB).toHaveLength(6)
    expect(linesAB.slice(0, 4).every((l) => l.look === "dashed")).toBe(true)
    expect(linesAB[4]).toEqual({ from: { x: 2, y: -3 }, to: { x: 2, y: -1 }, look: "measured" })
    expect(linesAB[5]).toEqual({ from: { x: 1, y: -3 }, to: { x: 2, y: -3 }, look: "measured" })
  })
})
