import { describe, expect, it } from "vitest"

import { clamp, layoutGrid, layoutLabels } from "./grid"

const monoWidth = (text: string) => text.length * 8.4

describe("clamp", () => {
  it("keeps values within the inclusive bounds", () => {
    expect(clamp(5, 0, 10)).toBe(5)
    expect(clamp(-3, 0, 10)).toBe(0)
    expect(clamp(14, 0, 10)).toBe(10)
  })
})

describe("layoutGrid", () => {
  it("picks 1-2-5 minor and major steps across the thirteen scales", () => {
    const cases: [number, number, number][] = [
      [0.01, 0.01, 0.02],
      [0.02, 0.02, 0.05],
      [0.05, 0.05, 0.1],
      [0.1, 0.1, 0.2],
      [0.2, 0.2, 0.5],
      [0.5, 0.5, 1],
      [1, 1, 2],
      [2, 2, 5],
      [5, 5, 10],
      [10, 10, 20],
      [20, 20, 50],
      [50, 50, 100],
      [100, 100, 200],
    ]
    for (const [scale, expectedMinor, expectedMajor] of cases) {
      const grid = layoutGrid(1034, 790, [0, 0], scale)
      expect(grid.steps).toEqual({ minor: expectedMinor, major: expectedMajor })
      expect(grid.steps.minor * grid.pxPerUnit).toBeCloseTo(25, 6)
    }
  })

  it("keeps minor spacing between 20 and 50 px at intermediate scales", () => {
    const grid = layoutGrid(800, 600, [0, 0], 0.3)
    expect(grid.steps.minor).toBe(0.5)
    expect(grid.steps.minor * grid.pxPerUnit).toBeGreaterThanOrEqual(20)
    expect(grid.steps.minor * grid.pxPerUnit).toBeLessThanOrEqual(50)
  })

  it("maps center and coordinates using floored center pixels and omits zero from grid lines", () => {
    const grid = layoutGrid(800, 600, [1.3, -0.7], 0.5)
    expect(grid.pxPerUnit).toBe(50)
    expect(grid.majorX.find((line) => line.unit === 1)?.px).toBeCloseTo(385, 6)
    expect(grid.majorY.find((line) => line.unit === -1)?.px).toBeCloseTo(315, 6)
    expect(grid.minorX.some((line) => line.unit === 0)).toBe(false)
    expect(grid.majorX.some((line) => line.unit === 0)).toBe(false)
    expect(grid.minorY.some((line) => line.unit === 0)).toBe(false)
    expect(grid.majorY.some((line) => line.unit === 0)).toBe(false)
  })

  it("reports null origins when axes move past the layout margin", () => {
    const offView = layoutGrid(400, 300, [30, 30], 0.5, 64)
    expect(offView.xOrigin).toBeNull()
    expect(offView.yOrigin).toBeNull()
  })
})

describe("layoutLabels", () => {
  it("places x labels, y labels, and a single origin zero using hyphen-minus", () => {
    const grid = layoutGrid(298, 238, [0, 0], 0.5, 64)
    const labels = layoutLabels(grid, 14, monoWidth)
    const xMinusOne = labels.find((l) => l.axis === "x" && l.text === "-1")
    const xOne = labels.find((l) => l.axis === "x" && l.text === "1")
    const originZero = labels.filter((l) => l.text === "0")
    const yMinusOne = labels.find((l) => l.axis === "y" && l.text === "-1")
    const yOne = labels.find((l) => l.axis === "y" && l.text === "1")

    expect(xMinusOne).toEqual({ axis: "x", text: "-1", right: 93, top: 125 })
    expect(xOne).toEqual({ axis: "x", text: "1", right: 193, top: 125 })
    expect(originZero).toEqual([{ axis: "x", text: "0", right: 143, top: 125 }])
    expect(yMinusOne).toEqual({ axis: "y", text: "-1", right: 143, top: 175 })
    expect(yOne).toEqual({ axis: "y", text: "1", right: 143, top: 75 })
  })

  it("thins x labels to multiples of twice the major step when labels would crowd and keeps the same set while panning", () => {
    const first = layoutGrid(700, 110, [100000, 0], 0.5, 64)
    const panned = layoutGrid(700, 110, [100000.4, 0], 0.5, 64)

    const firstX = layoutLabels(first, 14, monoWidth)
      .filter((l) => l.axis === "x")
      .map((l) => Number(l.text))
    const pannedX = layoutLabels(panned, 14, monoWidth)
      .filter((l) => l.axis === "x")
      .map((l) => Number(l.text))

    expect(firstX.length).toBeGreaterThan(0)
    expect(firstX.every((value) => value % 2 === 0)).toBe(true)
    expect(pannedX.every((value) => value % 2 === 0)).toBe(true)
    expect(pannedX).toContain(100000)
    expect(pannedX).toContain(100002)
  })

  it("keeps all x labels on the positive side at scale 100 and thins on the negative side due to the minus sign", () => {
    const positive = layoutGrid(1034, 790, [3000, 0], 100, 64)
    const negative = layoutGrid(1034, 790, [-3000, 0], 100, 64)

    const posX = layoutLabels(positive, 14, monoWidth)
      .filter((l) => l.axis === "x")
      .map((l) => Number(l.text))
    const negX = layoutLabels(negative, 14, monoWidth)
      .filter((l) => l.axis === "x")
      .map((l) => Number(l.text))

    expect(posX).toContain(3000)
    expect(posX).toContain(3200)
    expect(negX).toContain(-3200)
    expect(negX).not.toContain(-3000)
  })

  it("clamps x and y label rows inside canvas edges when axes leave the view and drops y labels colliding with the x row", () => {
    const axisLeft = layoutGrid(1034, 790, [30, 0], 0.5, 64)
    const leftYLabels = layoutLabels(axisLeft, 14, monoWidth).filter((l) => l.axis === "y")
    for (const label of leftYLabels) {
      expect(label.right - monoWidth(label.text)).toBeCloseTo(8, 6)
    }

    const axisRight = layoutGrid(1034, 790, [-30, 0], 0.5, 64)
    const rightYLabels = layoutLabels(axisRight, 14, monoWidth).filter((l) => l.axis === "y")
    for (const label of rightYLabels) {
      expect(label.right).toBe(1026)
    }

    const axisBelow = layoutGrid(1034, 790, [0, 30], 0.5, 64)
    const belowXLabels = layoutLabels(axisBelow, 14, monoWidth).filter((l) => l.axis === "x")
    expect(belowXLabels[0]?.top).toBe(768)

    const axisAbove = layoutGrid(1034, 790, [0, -30], 0.5, 64)
    const aboveXLabels = layoutLabels(axisAbove, 14, monoWidth).filter((l) => l.axis === "x")
    expect(aboveXLabels[0]?.top).toBe(8)

    const colliding = layoutGrid(1034, 790, [0, 30.1], 0.5, 64)
    const collidingYLabels = layoutLabels(colliding, 14, monoWidth).filter((l) => l.axis === "y")
    expect(collidingYLabels.some((l) => l.text === "23")).toBe(false)
  })
})
