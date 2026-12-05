import { describe, expect, it } from "vitest"

import type { ThemeVars } from "#src/state/useAppTheme"

import { planeFont } from "../constants"
import {
  drawCartesianPlane,
  fromPx,
  hitTest,
  toPx,
  type PlotCurve,
  type PlotHandle,
  type PlotLine,
  type PlotMarker,
} from "./drawCartesianPlane"
import { drawScaleLegend } from "./drawScaleLegend"
import { layoutGrid } from "./grid"

const testTheme: ThemeVars = {
  background: "rgb(10, 15, 25)",
  foreground: "rgb(240, 244, 248)",
  foregroundMuted: "rgb(148, 163, 184)",
  card: "rgb(20, 28, 42)",
  primary: "rgb(56, 189, 248)",
  chartLine: "rgb(56, 189, 248)",
  chartAccent: "rgb(125, 211, 252)",
  chartGrid: "rgb(30, 41, 59)",
  chartGridMajor: "rgb(51, 65, 85)",
  chartAxis: "rgb(100, 116, 139)",
  ordinal01: "rgb(56, 189, 248)",
  ordinal02: "rgb(251, 146, 60)",
  ordinal03: "rgb(168, 85, 247)",
  ordinal04: "rgb(34, 197, 94)",
  ordinal05: "rgb(244, 63, 94)",
  ordinal06: "rgb(234, 179, 8)",
  ordinal07: "rgb(20, 184, 166)",
  ordinal08: "rgb(236, 72, 153)",
  ordinal09: "rgb(99, 102, 241)",
  ordinal10: "rgb(132, 204, 22)",
  ordinal11: "rgb(249, 115, 22)",
  ordinal12: "rgb(14, 165, 233)",
  shadowCard: "rgba(0, 0, 0, 0.12) 0px 6px 18px 0px",
}

type DrawOp =
  | { kind: "stroke"; strokeStyle: string; lineWidth: number; dash: number[]; alpha: number }
  | { kind: "fill"; fillStyle: string; alpha: number }
  | { kind: "fillText"; text: string; x: number; y: number; font: string; fillStyle: string }
  | { kind: "arc"; x: number; y: number; r: number }
  | { kind: "moveTo"; x: number; y: number }
  | { kind: "lineTo"; x: number; y: number }

const createRecordingContext = (measureTextWidth: (text: string, font: string) => number) => {
  const ops: DrawOp[] = []
  let strokeStyle = ""
  let fillStyle = ""
  let lineWidth = 1
  let lineCap: CanvasLineCap = "butt"
  let lineJoin: CanvasLineJoin = "miter"
  let globalAlpha = 1
  let lineDash: number[] = []
  let lineDashOffset = 0
  let font = ""
  let textAlign: CanvasTextAlign = "start"
  let textBaseline: CanvasTextBaseline = "alphabetic"
  let shadowColor = "transparent"
  let shadowOffsetX = 0
  let shadowOffsetY = 0
  let shadowBlur = 0

  type Saved = {
    strokeStyle: string
    fillStyle: string
    lineWidth: number
    lineCap: CanvasLineCap
    lineJoin: CanvasLineJoin
    globalAlpha: number
    lineDash: number[]
    lineDashOffset: number
    font: string
    textAlign: CanvasTextAlign
    textBaseline: CanvasTextBaseline
    shadowColor: string
    shadowOffsetX: number
    shadowOffsetY: number
    shadowBlur: number
  }
  const stack: Saved[] = []

  const ctx = {
    get strokeStyle() {
      return strokeStyle
    },
    set strokeStyle(v: string) {
      strokeStyle = v
    },
    get fillStyle() {
      return fillStyle
    },
    set fillStyle(v: string) {
      fillStyle = v
    },
    get lineWidth() {
      return lineWidth
    },
    set lineWidth(v: number) {
      lineWidth = v
    },
    get lineCap() {
      return lineCap
    },
    set lineCap(v: CanvasLineCap) {
      lineCap = v
    },
    get lineJoin() {
      return lineJoin
    },
    set lineJoin(v: CanvasLineJoin) {
      lineJoin = v
    },
    get globalAlpha() {
      return globalAlpha
    },
    set globalAlpha(v: number) {
      globalAlpha = v
    },
    get lineDashOffset() {
      return lineDashOffset
    },
    set lineDashOffset(v: number) {
      lineDashOffset = v
    },
    get font() {
      return font
    },
    set font(v: string) {
      font = v
    },
    get textAlign() {
      return textAlign
    },
    set textAlign(v: CanvasTextAlign) {
      textAlign = v
    },
    get textBaseline() {
      return textBaseline
    },
    set textBaseline(v: CanvasTextBaseline) {
      textBaseline = v
    },
    get shadowColor() {
      return shadowColor
    },
    set shadowColor(v: string) {
      shadowColor = v
    },
    get shadowOffsetX() {
      return shadowOffsetX
    },
    set shadowOffsetX(v: number) {
      shadowOffsetX = v
    },
    get shadowOffsetY() {
      return shadowOffsetY
    },
    set shadowOffsetY(v: number) {
      shadowOffsetY = v
    },
    get shadowBlur() {
      return shadowBlur
    },
    set shadowBlur(v: number) {
      shadowBlur = v
    },
    save() {
      stack.push({
        strokeStyle,
        fillStyle,
        lineWidth,
        lineCap,
        lineJoin,
        globalAlpha,
        lineDash: [...lineDash],
        lineDashOffset,
        font,
        textAlign,
        textBaseline,
        shadowColor,
        shadowOffsetX,
        shadowOffsetY,
        shadowBlur,
      })
    },
    restore() {
      const prev = stack.pop()
      if (!prev) {
        return
      }
      strokeStyle = prev.strokeStyle
      fillStyle = prev.fillStyle
      lineWidth = prev.lineWidth
      lineCap = prev.lineCap
      lineJoin = prev.lineJoin
      globalAlpha = prev.globalAlpha
      lineDash = prev.lineDash
      lineDashOffset = prev.lineDashOffset
      font = prev.font
      textAlign = prev.textAlign
      textBaseline = prev.textBaseline
      shadowColor = prev.shadowColor
      shadowOffsetX = prev.shadowOffsetX
      shadowOffsetY = prev.shadowOffsetY
      shadowBlur = prev.shadowBlur
    },
    beginPath() {},
    closePath() {},
    moveTo(x: number, y: number) {
      ops.push({ kind: "moveTo", x, y })
    },
    lineTo(x: number, y: number) {
      ops.push({ kind: "lineTo", x, y })
    },
    arcTo() {},
    arc(x: number, y: number, r: number) {
      ops.push({ kind: "arc", x, y, r })
    },
    setLineDash(segments: number[]) {
      lineDash = [...segments]
    },
    stroke() {
      ops.push({ kind: "stroke", strokeStyle, lineWidth, dash: [...lineDash], alpha: globalAlpha })
    },
    fill() {
      ops.push({ kind: "fill", fillStyle, alpha: globalAlpha })
    },
    fillText(text: string, x: number, y: number) {
      ops.push({ kind: "fillText", text, x, y, font, fillStyle })
    },
    measureText(text: string) {
      return { width: measureTextWidth(text, font) }
    },
    getTransform() {
      return { a: 2 }
    },
  } as unknown as CanvasRenderingContext2D

  return { ctx, ops }
}

const fixedWidth = () => 40

describe("toPx and fromPx", () => {
  it("converts between plane coordinates and canvas pixels", () => {
    const grid = layoutGrid(400, 300, [0, 0], 0.5)
    expect(toPx(grid, { x: 0, y: 0 })).toEqual([200, 150])
    expect(toPx(grid, { x: 1, y: 1 })).toEqual([250, 100])
    expect(fromPx(grid, [250, 100])).toEqual({ x: 1, y: 1 })
  })
})

describe("hitTest", () => {
  it("uses diamond, square, and marker hit areas for mouse and a 48 px square for touch", () => {
    const grid = layoutGrid(400, 300, [0, 0], 0.5)
    const noop = () => {}
    const items: (PlotHandle | PlotMarker)[] = [
      { point: { x: 0, y: 0 }, shape: "diamond", handlers: { onPointerDown: noop } },
      { point: { x: 2, y: 0 }, shape: "square", handlers: { onPointerDown: noop } },
      { point: { x: -2, y: 0 }, ink: "ordinal05", handlers: { onPointerDown: noop } },
    ]

    expect(hitTest(grid, items, [205, 155], "mouse")).toBe(0)
    expect(hitTest(grid, items, [206, 156], "mouse")).toBe(-1)
    expect(hitTest(grid, items, [218, 150], "touch")).toBe(0)
    expect(hitTest(grid, items, [225, 150], "touch")).toBe(-1)

    expect(hitTest(grid, items, [308, 158], "mouse")).toBe(1)
    expect(hitTest(grid, items, [309, 150], "mouse")).toBe(-1)
    expect(hitTest(grid, items, [324, 174], "touch")).toBe(1)

    expect(hitTest(grid, items, [124, 174], "mouse")).toBe(2)
    expect(hitTest(grid, items, [125, 150], "mouse")).toBe(-1)
  })

  it("prefers later items over earlier ones and ignores items without handlers", () => {
    const grid = layoutGrid(400, 300, [0, 0], 0.5)
    const noop = () => {}
    const items: (PlotHandle | PlotMarker)[] = [
      { point: { x: 1, y: 1 }, shape: "square", handlers: { onPointerDown: noop } },
      { point: { x: 1, y: 1 }, ink: "ordinal05", handlers: { onPointerDown: noop } },
      { point: { x: 1, y: 1 }, ink: "ordinal02" },
    ]
    expect(hitTest(grid, items, [250, 100], "mouse")).toBe(1)
  })
})

describe("drawCartesianPlane fixed label placement (User Pitfall #2)", () => {
  const findNameText = (ops: DrawOp[], name: string) =>
    ops.find((op): op is Extract<DrawOp, { kind: "fillText" }> => op.kind === "fillText" && op.text === name)

  it("places a point label at the pure fixed offset so moving P by a small delta moves the label by the exact same delta", () => {
    const grid = layoutGrid(1034, 790, [0, 0], 0.5)
    const curve: PlotCurve = { fn: (x) => 2 * (x - 1) ** 2 - 3, alpha: 1, drawTo: 1 }

    const frame1 = createRecordingContext(fixedWidth)
    drawCartesianPlane(
      frame1.ctx,
      grid,
      testTheme,
      planeFont,
      [curve],
      [],
      [],
      [{ point: { x: 0.8, y: -2.92 }, ink: "ordinal05", label: { name: "P", coords: "(0.80, −2.92)" } }],
    )

    const frame2 = createRecordingContext(fixedWidth)
    drawCartesianPlane(
      frame2.ctx,
      grid,
      testTheme,
      planeFont,
      [curve],
      [],
      [],
      [{ point: { x: 0.85, y: -2.96 }, ink: "ordinal05", label: { name: "P", coords: "(0.85, −2.96)" } }],
    )

    const p1 = findNameText(frame1.ops, "P")
    const p2 = findNameText(frame2.ops, "P")
    expect(p1).toBeDefined()
    expect(p2).toBeDefined()
    expect(p2!.x - p1!.x).toBeCloseTo(2.5, 6)
    expect(p2!.y - p1!.y).toBeCloseTo(2, 6)
  })

  it("never shifts P's label when curves change or when Q overlaps P, and draws Q over P", () => {
    const grid = layoutGrid(1034, 790, [0, 0], 0.5)
    const pMarker: PlotMarker = {
      point: { x: 0.5, y: 3 },
      ink: "ordinal05",
      label: { name: "P", coords: "(0.50, 3.00)" },
    }
    const qMarker: PlotMarker = {
      point: { x: 0.5, y: 3 },
      ink: "ordinal02",
      shape: "ring",
      dropLines: true,
      guide: true,
      label: { name: "Q", coords: "(0.50, 3.00)" },
    }

    const solo = createRecordingContext(fixedWidth)
    drawCartesianPlane(
      solo.ctx,
      grid,
      testTheme,
      planeFont,
      [{ fn: (x) => x, alpha: 1, drawTo: 1 }],
      [],
      [],
      [pMarker],
    )

    const crowded = createRecordingContext(fixedWidth)
    drawCartesianPlane(
      crowded.ctx,
      grid,
      testTheme,
      planeFont,
      [{ fn: Math.sin, alpha: 1, drawTo: 1 }],
      [{ point: { x: 0.5, y: 3 }, shape: "square" }],
      [],
      [pMarker, qMarker],
    )

    const pSolo = findNameText(solo.ops, "P")
    const pCrowded = findNameText(crowded.ops, "P")
    const qCrowded = findNameText(crowded.ops, "Q")
    expect(pCrowded?.x).toBe(pSolo?.x)
    expect(pCrowded?.y).toBe(pSolo?.y)
    expect(qCrowded).toBeDefined()
    expect(crowded.ops.indexOf(qCrowded!)).toBeGreaterThan(crowded.ops.indexOf(pCrowded!))
  })
})

describe("drawCartesianPlane edge clamp and directional arrow", () => {
  it("clamps point labels 12 px inside all four edges and adds an off-edge arrow lead", () => {
    const grid = layoutGrid(400, 300, [0, 0], 0.5)
    const cases: { point: { x: number; y: number }; expectedTextX: number; expectedTextY: number }[] = [
      { point: { x: -1, y: 20 }, expectedTextX: 172 + 14 + 16, expectedTextY: 12 + 8 + 17.74 },
      { point: { x: -1, y: -20 }, expectedTextX: 172 + 14 + 16, expectedTextY: 247 + 8 + 17.74 },
      { point: { x: -20, y: 1 }, expectedTextX: 12 + 14 + 16, expectedTextY: 45.8 + 8 + 17.74 },
      { point: { x: 20, y: 1 }, expectedTextX: 258 + 14 + 16, expectedTextY: 45.8 + 8 + 17.74 },
    ]

    for (const { point, expectedTextX, expectedTextY } of cases) {
      const rec = createRecordingContext(fixedWidth)
      drawCartesianPlane(
        rec.ctx,
        grid,
        testTheme,
        planeFont,
        [],
        [],
        [],
        [{ point, ink: "ordinal05", label: { name: "P", coords: "(0.00, 0.00)" } }],
      )
      const nameOp = rec.ops.find(
        (op): op is Extract<DrawOp, { kind: "fillText" }> => op.kind === "fillText" && op.text === "P",
      )
      expect(nameOp).toBeDefined()
      expect(nameOp!.x).toBeCloseTo(expectedTextX, 4)
      expect(nameOp!.y).toBeCloseTo(expectedTextY, 4)
      const arrowFill = rec.ops.some((op) => op.kind === "fill" && op.fillStyle === testTheme.ordinal05)
      expect(arrowFill).toBe(true)
    }
  })
})

describe("drawCartesianPlane drawing order and font hold", () => {
  it("skips axis labels, point labels, and the scale legend while font is null", () => {
    const grid = layoutGrid(400, 300, [0, 0], 0.5)
    const rec = createRecordingContext(fixedWidth)
    drawCartesianPlane(
      rec.ctx,
      grid,
      testTheme,
      null,
      [{ fn: (x) => x, alpha: 1, drawTo: 1 }],
      [],
      [],
      [{ point: { x: 1, y: 1 }, ink: "ordinal05", label: { name: "P", coords: "(1.00, 1.00)" } }],
    )
    drawScaleLegend(rec.ctx, grid, testTheme, null)
    expect(rec.ops.filter((op) => op.kind === "fillText")).toHaveLength(0)
  })

  it("draws in fixed order: grid, axes, labels, dashed curve, guide lines, solid curve, resting marker, handles, active marker", () => {
    const grid = layoutGrid(400, 300, [0, 0], 0.5)
    const rec = createRecordingContext(fixedWidth)
    const curves: PlotCurve[] = [
      { fn: (x) => x * x, alpha: 1, drawTo: 1, dashed: true },
      { fn: (x) => 2 * x * x, alpha: 1, drawTo: 1 },
    ]
    const lines: PlotLine[] = [{ from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, look: "arrow" }]
    const handles: PlotHandle[] = [{ point: { x: 1, y: 1 }, shape: "square" }]
    const markers: PlotMarker[] = [
      { point: { x: 1, y: 1 }, ink: "ordinal05", label: { name: "P", coords: "(1.00, 1.00)" } },
      {
        point: { x: 2, y: 2 },
        ink: "ordinal02",
        shape: "ring",
        dropLines: true,
        guide: true,
        label: { name: "Q", coords: "(2.00, 2.00)" },
      },
    ]

    drawCartesianPlane(rec.ctx, grid, testTheme, planeFont, curves, handles, lines, markers)

    const idxMinorGrid = rec.ops.findIndex(
      (op) => op.kind === "stroke" && op.strokeStyle === testTheme.chartGrid && op.lineWidth === 1,
    )
    const idxMajorGrid = rec.ops.findIndex(
      (op) => op.kind === "stroke" && op.strokeStyle === testTheme.chartGridMajor && op.lineWidth === 1,
    )
    const idxAxis = rec.ops.findIndex(
      (op) => op.kind === "stroke" && op.strokeStyle === testTheme.chartAxis && op.lineWidth === 2,
    )
    const idxAxisLabel = rec.ops.findIndex((op) => op.kind === "fillText" && op.text === "0")
    const idxDashedCurve = rec.ops.findIndex(
      (op) => op.kind === "stroke" && op.strokeStyle === testTheme.foregroundMuted && op.lineWidth === 2,
    )
    const idxGuideLine = rec.ops.findIndex(
      (op) => op.kind === "stroke" && op.strokeStyle === testTheme.primary && op.lineWidth === 2.5,
    )
    const idxSolidCurve = rec.ops.findIndex(
      (op) => op.kind === "stroke" && op.strokeStyle === testTheme.chartLine && op.lineWidth === 3,
    )
    const idxRestingP = rec.ops.findIndex((op) => op.kind === "fillText" && op.text === "P")
    const idxHandle = rec.ops.findLastIndex(
      (op) => op.kind === "stroke" && op.strokeStyle === testTheme.primary && op.lineWidth === 2.5,
    )
    const idxActiveQDrop = rec.ops.findIndex(
      (op) => op.kind === "stroke" && op.strokeStyle === testTheme.ordinal02 && op.lineWidth === 1.5,
    )
    const idxActiveQ = rec.ops.findIndex((op) => op.kind === "fillText" && op.text === "Q")

    expect(idxMinorGrid).toBeGreaterThanOrEqual(0)
    expect(idxMajorGrid).toBeGreaterThan(idxMinorGrid)
    expect(idxAxis).toBeGreaterThan(idxMajorGrid)
    expect(idxAxisLabel).toBeGreaterThan(idxAxis)
    expect(idxDashedCurve).toBeGreaterThan(idxAxisLabel)
    expect(idxGuideLine).toBeGreaterThan(idxDashedCurve)
    expect(idxSolidCurve).toBeGreaterThan(idxGuideLine)
    expect(idxRestingP).toBeGreaterThan(idxSolidCurve)
    expect(idxHandle).toBeGreaterThan(idxRestingP)
    expect(idxActiveQDrop).toBeGreaterThan(idxHandle)
    expect(idxActiveQ).toBeGreaterThan(idxActiveQDrop)
  })

  it("draws the scale legend text with two decimals when font is ready", () => {
    const grid = layoutGrid(400, 300, [0, 0], 0.5)
    const rec = createRecordingContext(fixedWidth)
    drawScaleLegend(rec.ctx, grid, testTheme, planeFont)
    const legendText = rec.ops.find(
      (op): op is Extract<DrawOp, { kind: "fillText" }> => op.kind === "fillText" && op.text === "0.50 u",
    )
    expect(legendText).toBeDefined()
  })
})
