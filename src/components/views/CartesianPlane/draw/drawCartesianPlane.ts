import type { ThemeVars } from "#src/state/useAppTheme"

import { labelLetterFont, labelNumberFont, planeFontSize } from "../constants"
import { clamp, layoutLabels, type GridLayout, type GridLine } from "./grid"

export type PlotFunction = (x: number) => number
export type PlotCurve = { fn: PlotFunction; alpha: number; drawTo: number; dashed?: boolean }
export type PlotPoint = { x: number; y: number }
export type PlotMouseHandlerAction = "onHover" | "onHoverEnd" | "onPointerDown" | "onDrag" | "onPointerUp"
export type PlotHandleMouseHandlers = Partial<
  Record<PlotMouseHandlerAction, (e: PointerEvent, point: PlotPoint) => void>
>
export type PlotHandle = { point: PlotPoint; shape: "diamond" | "square"; handlers?: PlotHandleMouseHandlers }
export type PlotLine = { from: PlotPoint; to: PlotPoint; look: "arrow" | "dashed" | "measured" }
export type PlotLabel = { name: string; coords: string }
export type PlotMarker = {
  point: PlotPoint
  ink: keyof ThemeVars
  shape?: "bullseye" | "ring"
  label?: PlotLabel
  dropLines?: boolean
  guide?: boolean
  handlers?: PlotHandleMouseHandlers
}

type CurveLook = {
  color: keyof ThemeVars
  width: number
  cap: CanvasLineCap
  dash: number[]
  dashOffset: number
  alpha: number
}

const solidLook: CurveLook = {
  color: "chartLine",
  width: 3,
  cap: "butt",
  dash: [],
  dashOffset: 0,
  alpha: 1,
}

const dashedLook: CurveLook = {
  color: "foregroundMuted",
  width: 2,
  cap: "round",
  dash: [6, 6],
  dashOffset: 3,
  alpha: 0.75,
}

const tickHalf = 5
const axisLineWidth = 2
const overshootPx = 10_000

const lineLooks = {
  arrow: {
    width: 2.5,
    dash: [] as number[],
    dashOffset: 0,
    alpha: 1,
    startTick: 9,
    endTick: 0,
    arrowHead: true,
  },
  dashed: {
    width: 1.5,
    dash: [5, 4],
    dashOffset: 2.5,
    alpha: 0.8,
    startTick: 0,
    endTick: 0,
    arrowHead: false,
  },
  measured: {
    width: 3,
    dash: [] as number[],
    dashOffset: 0,
    alpha: 1,
    startTick: 7,
    endTick: 7,
    arrowHead: false,
  },
} as const

const tickWidth = 2
const arrowHeadLength = 9.8
const arrowHeadHalf = 4.9

const diamondRadius = 10
const squareSide = 16
const squareRadius = 3
const handleStroke = 2.5

const guideWidth = 1
const guideDash = [4, 6]
const guideDashOffset = 2

const dropWidth = 1.5
const dropDash = [5, 4]
const dropDashOffset = 2.5

const markerRadius = 12
const markerLooks = {
  bullseye: { ringWidth: 2.5, coreRadius: 6 },
  ring: { ringWidth: 3, coreRadius: 3 },
} as const

const labelLetter = { height: 25, baseline: 17.74 }
const labelNumber = { height: 22, baseline: 17.81 }
const labelRow = Math.max(labelLetter.height, labelNumber.height)
const labelPadX = 12
const labelPadY = 6
const labelBorder = 2
const labelRunGap = 6
const labelGap = 22
const labelRise = 0.6
const labelEdgeMargin = 12
const arrowBox = 12
const arrowSize = 10
const arrowPadLeft = 8
const arrowGap = 8

const markerHitBox = 48

type EdgeDir = "up" | "down" | "left" | "right"

const roundedRectPath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void => {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

export const toPx = (grid: GridLayout, point: PlotPoint): [number, number] => [
  grid.origin[0] + point.x * grid.pxPerUnit,
  grid.origin[1] - point.y * grid.pxPerUnit,
]

export const fromPx = (grid: GridLayout, [px, py]: [number, number]): PlotPoint => ({
  x: (px - grid.origin[0]) / grid.pxPerUnit,
  y: (grid.origin[1] - py) / grid.pxPerUnit,
})

const strokeGridLines = (
  ctx: CanvasRenderingContext2D,
  linesX: readonly GridLine[],
  linesY: readonly GridLine[],
  width: number,
  height: number,
  color: string,
): void => {
  if (linesX.length === 0 && linesY.length === 0) {
    return
  }
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  ctx.beginPath()
  for (const line of linesX) {
    ctx.moveTo(line.px, 0)
    ctx.lineTo(line.px, height)
  }
  for (const line of linesY) {
    ctx.moveTo(0, line.px)
    ctx.lineTo(width, line.px)
  }
  ctx.stroke()
  ctx.restore()
}

const drawGrid = (ctx: CanvasRenderingContext2D, grid: GridLayout, theme: ThemeVars): void => {
  strokeGridLines(ctx, grid.minorX, grid.minorY, grid.width, grid.height, theme.chartGrid)
  strokeGridLines(ctx, grid.majorX, grid.majorY, grid.width, grid.height, theme.chartGridMajor)
}

const drawAxis = (ctx: CanvasRenderingContext2D, grid: GridLayout, theme: ThemeVars): void => {
  if (grid.xOrigin === null && grid.yOrigin === null) {
    return
  }
  ctx.save()
  ctx.strokeStyle = theme.chartAxis
  ctx.lineWidth = axisLineWidth
  ctx.beginPath()
  if (grid.yOrigin !== null) {
    ctx.moveTo(0, grid.yOrigin)
    ctx.lineTo(grid.width, grid.yOrigin)
    for (const line of grid.majorX) {
      ctx.moveTo(line.px, grid.yOrigin - tickHalf)
      ctx.lineTo(line.px, grid.yOrigin + tickHalf)
    }
  }
  if (grid.xOrigin !== null) {
    ctx.moveTo(grid.xOrigin, 0)
    ctx.lineTo(grid.xOrigin, grid.height)
    for (const line of grid.majorY) {
      ctx.moveTo(grid.xOrigin - tickHalf, line.px)
      ctx.lineTo(grid.xOrigin + tickHalf, line.px)
    }
  }
  ctx.stroke()
  ctx.restore()
}

const drawAxisLabels = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  font: string,
): void => {
  ctx.save()
  ctx.font = font
  ctx.fillStyle = theme.foregroundMuted
  ctx.textAlign = "right"
  ctx.textBaseline = "top"
  const labels = layoutLabels(grid, planeFontSize, (text) => ctx.measureText(text).width)
  for (const label of labels) {
    ctx.fillText(label.text, label.right, label.top)
  }
  ctx.restore()
}

const visibleSegmentLength = (x0: number, y0: number, x1: number, y1: number, height: number): number => {
  if ((y0 < 0 && y1 < 0) || (y0 > height && y1 > height)) {
    return 0
  }
  return Math.hypot(x1 - x0, y1 - y0)
}

const drawCurve = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  curve: PlotCurve,
): void => {
  if (curve.alpha <= 0 || curve.drawTo <= 0) {
    return
  }
  const look = curve.dashed ? dashedLook : solidLook
  const [originX, originY] = grid.origin
  const maxPx = Math.ceil(grid.width)
  const samples: ([number, number] | null)[] = []

  for (let px = 0; px <= maxPx; px++) {
    const x = (px - originX) / grid.pxPerUnit
    const yVal = curve.fn(x)
    if (!Number.isFinite(yVal)) {
      samples.push(null)
      continue
    }
    const py = clamp(originY - yVal * grid.pxPerUnit, -overshootPx, grid.height + overshootPx)
    samples.push([px, py])
  }

  ctx.save()
  ctx.strokeStyle = theme[look.color]
  ctx.lineWidth = look.width
  ctx.lineCap = look.cap
  ctx.lineJoin = "round"
  ctx.globalAlpha = look.alpha * curve.alpha
  ctx.setLineDash(look.dash)
  ctx.lineDashOffset = look.dashOffset
  ctx.beginPath()

  if (curve.drawTo >= 1) {
    let penDown = false
    for (const sample of samples) {
      if (sample === null) {
        penDown = false
        continue
      }
      if (!penDown) {
        ctx.moveTo(sample[0], sample[1])
        penDown = true
      } else {
        ctx.lineTo(sample[0], sample[1])
      }
    }
  } else {
    let totalVisible = 0
    for (let i = 1; i < samples.length; i++) {
      const prev = samples[i - 1]
      const curr = samples[i]
      if (prev && curr) {
        totalVisible += visibleSegmentLength(prev[0], prev[1], curr[0], curr[1], grid.height)
      }
    }
    const target = totalVisible * curve.drawTo
    if (target > 0) {
      let drawn = 0
      let penDown = false
      for (let i = 0; i < samples.length; i++) {
        const curr = samples[i]
        if (!curr) {
          penDown = false
          continue
        }
        const prev = i > 0 ? samples[i - 1] : null
        if (!prev || !penDown) {
          ctx.moveTo(curr[0], curr[1])
          penDown = true
          continue
        }
        const vis = visibleSegmentLength(prev[0], prev[1], curr[0], curr[1], grid.height)
        if (drawn + vis >= target && vis > 0) {
          const t = (target - drawn) / vis
          ctx.lineTo(prev[0] + t * (curr[0] - prev[0]), prev[1] + t * (curr[1] - prev[1]))
          break
        }
        ctx.lineTo(curr[0], curr[1])
        drawn += vis
      }
    }
  }

  ctx.stroke()
  ctx.restore()
}

const drawLine = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  line: PlotLine,
): void => {
  const [x1, y1] = toPx(grid, line.from)
  const [x2, y2] = toPx(grid, line.to)
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  if (len === 0) {
    return
  }

  const ux = dx / len
  const uy = dy / len
  const px = -uy
  const py = ux
  const look = lineLooks[line.look]

  ctx.save()
  ctx.strokeStyle = theme.primary
  ctx.fillStyle = theme.primary
  ctx.globalAlpha = look.alpha
  ctx.lineCap = "butt"

  const trim = look.arrowHead ? Math.min(len, look.width) : 0
  const endX = x2 - ux * trim
  const endY = y2 - uy * trim

  ctx.lineWidth = look.width
  ctx.setLineDash([...look.dash])
  ctx.lineDashOffset = look.dashOffset
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(endX, endY)
  ctx.stroke()

  if (look.startTick > 0 || look.endTick > 0) {
    ctx.setLineDash([])
    ctx.lineDashOffset = 0
    ctx.lineWidth = tickWidth
    ctx.beginPath()
    if (look.startTick > 0) {
      ctx.moveTo(x1 - px * look.startTick, y1 - py * look.startTick)
      ctx.lineTo(x1 + px * look.startTick, y1 + py * look.startTick)
    }
    if (look.endTick > 0) {
      ctx.moveTo(x2 - px * look.endTick, y2 - py * look.endTick)
      ctx.lineTo(x2 + px * look.endTick, y2 + py * look.endTick)
    }
    ctx.stroke()
  }

  if (look.arrowHead) {
    const bx = x2 - ux * arrowHeadLength
    const by = y2 - uy * arrowHeadLength
    ctx.beginPath()
    ctx.moveTo(x2, y2)
    ctx.lineTo(bx + px * arrowHeadHalf, by + py * arrowHeadHalf)
    ctx.lineTo(bx - px * arrowHeadHalf, by - py * arrowHeadHalf)
    ctx.closePath()
    ctx.fill()
  }

  ctx.restore()
}

const drawHandle = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  handle: PlotHandle,
): void => {
  const [px, py] = toPx(grid, handle.point)
  ctx.save()
  ctx.fillStyle = theme.background
  ctx.strokeStyle = theme.primary
  ctx.lineWidth = handleStroke
  ctx.lineJoin = "round"

  if (handle.shape === "diamond") {
    ctx.beginPath()
    ctx.moveTo(px, py - diamondRadius)
    ctx.lineTo(px + diamondRadius, py)
    ctx.lineTo(px, py + diamondRadius)
    ctx.lineTo(px - diamondRadius, py)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else {
    const size = squareSide - handleStroke
    roundedRectPath(ctx, px - size / 2, py - size / 2, size, size, squareRadius)
    ctx.fill()
    ctx.stroke()
  }

  ctx.restore()
}

const drawGuide = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  marker: PlotMarker,
): void => {
  const [px] = toPx(grid, marker.point)
  if (px < 0 || px > grid.width) {
    return
  }
  ctx.save()
  ctx.strokeStyle = theme.foregroundMuted
  ctx.lineWidth = guideWidth
  ctx.lineCap = "butt"
  ctx.setLineDash(guideDash)
  ctx.lineDashOffset = guideDashOffset
  ctx.beginPath()
  ctx.moveTo(px, 0)
  ctx.lineTo(px, grid.height)
  ctx.stroke()
  ctx.restore()
}

const drawDropLines = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  marker: PlotMarker,
): void => {
  const [px, py] = toPx(grid, marker.point)
  const drawVertical = px >= 0 && px <= grid.width
  const drawHorizontal = py >= 0 && py <= grid.height
  if (!drawVertical && !drawHorizontal) {
    return
  }
  ctx.save()
  ctx.strokeStyle = theme[marker.ink]
  ctx.lineWidth = dropWidth
  ctx.lineCap = "butt"
  ctx.setLineDash(dropDash)
  ctx.lineDashOffset = dropDashOffset
  ctx.beginPath()
  if (drawVertical) {
    ctx.moveTo(px, clamp(py, 0, grid.height))
    ctx.lineTo(px, clamp(grid.origin[1], 0, grid.height))
  }
  if (drawHorizontal) {
    ctx.moveTo(clamp(px, 0, grid.width), py)
    ctx.lineTo(clamp(grid.origin[0], 0, grid.width), py)
  }
  ctx.stroke()
  ctx.restore()
}

const drawMarker = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  marker: PlotMarker,
): void => {
  const [px, py] = toPx(grid, marker.point)
  const shape = marker.shape ?? "bullseye"
  const look = markerLooks[shape]
  const ink = theme[marker.ink]
  const ringColor = shape === "bullseye" ? theme.foreground : ink
  const coreColor = shape === "bullseye" ? ink : theme.foreground

  ctx.save()
  ctx.fillStyle = theme.background
  ctx.beginPath()
  ctx.arc(px, py, markerRadius, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = ringColor
  ctx.lineWidth = look.ringWidth
  ctx.beginPath()
  ctx.arc(px, py, markerRadius - look.ringWidth / 2, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = coreColor
  ctx.beginPath()
  ctx.arc(px, py, look.coreRadius, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

const offEdge = (px: number, py: number, width: number, height: number): EdgeDir | null => {
  const overLeft = px < 0 ? -px : 0
  const overRight = px > width ? px - width : 0
  const overTop = py < 0 ? -py : 0
  const overBottom = py > height ? py - height : 0
  const overX = Math.max(overLeft, overRight)
  const overY = Math.max(overTop, overBottom)
  if (overX === 0 && overY === 0) {
    return null
  }
  if (overY >= overX) {
    return overTop > 0 ? "up" : "down"
  }
  return overLeft > 0 ? "left" : "right"
}

const drawEdgeArrow = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: EdgeDir,
  color: string,
): void => {
  const half = arrowSize / 2
  ctx.fillStyle = color
  ctx.beginPath()
  if (dir === "up") {
    ctx.moveTo(cx, cy - half)
    ctx.lineTo(cx + half, cy + half)
    ctx.lineTo(cx - half, cy + half)
  } else if (dir === "down") {
    ctx.moveTo(cx, cy + half)
    ctx.lineTo(cx + half, cy - half)
    ctx.lineTo(cx - half, cy - half)
  } else if (dir === "left") {
    ctx.moveTo(cx - half, cy)
    ctx.lineTo(cx + half, cy - half)
    ctx.lineTo(cx + half, cy + half)
  } else {
    ctx.moveTo(cx + half, cy)
    ctx.lineTo(cx - half, cy - half)
    ctx.lineTo(cx - half, cy + half)
  }
  ctx.closePath()
  ctx.fill()
}

const drawLabel = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  marker: PlotMarker,
): void => {
  const { label } = marker
  if (!label) {
    return
  }
  const [px, py] = toPx(grid, marker.point)
  const dir = offEdge(px, py, grid.width, grid.height)
  const lead = dir ? arrowPadLeft + arrowBox + arrowGap - labelPadX : 0

  ctx.save()
  ctx.font = labelLetterFont
  const nameWidth = Math.ceil(ctx.measureText(label.name).width)
  ctx.font = labelNumberFont
  const coordsWidth = Math.ceil(ctx.measureText(label.coords).width)

  const w = (labelBorder + labelPadX) * 2 + lead + nameWidth + labelRunGap + coordsWidth
  const h = (labelBorder + labelPadY) * 2 + labelRow
  const x = clamp(px + labelGap, labelEdgeMargin, grid.width - labelEdgeMargin - w)
  const y = clamp(py - labelGap * labelRise - h, labelEdgeMargin, grid.height - labelEdgeMargin - h)

  const ink = theme[marker.ink]
  roundedRectPath(
    ctx,
    x + labelBorder / 2,
    y + labelBorder / 2,
    w - labelBorder,
    h - labelBorder,
    (h - labelBorder) / 2,
  )
  ctx.fillStyle = theme.card
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.lineWidth = labelBorder
  ctx.stroke()

  if (dir) {
    drawEdgeArrow(ctx, x + labelBorder + arrowPadLeft + arrowBox / 2, y + h / 2, dir, ink)
  }

  const contentTop = y + labelBorder + labelPadY
  const textX = x + labelBorder + labelPadX + lead
  ctx.fillStyle = theme.foreground
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"

  ctx.font = labelLetterFont
  ctx.fillText(label.name, textX, contentTop + (labelRow - labelLetter.height) / 2 + labelLetter.baseline)

  ctx.font = labelNumberFont
  ctx.fillText(
    label.coords,
    textX + nameWidth + labelRunGap,
    contentTop + (labelRow - labelNumber.height) / 2 + labelNumber.baseline,
  )

  ctx.restore()
}

export const hitTest = (
  grid: GridLayout,
  items: readonly (PlotHandle | PlotMarker)[],
  [px, py]: [number, number],
  pointerType = "mouse",
): number => {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i]
    if (!item || !item.handlers) {
      continue
    }
    const [hx, hy] = toPx(grid, item.point)
    const dx = Math.abs(px - hx)
    const dy = Math.abs(py - hy)
    if (pointerType === "touch") {
      if (Math.max(dx, dy) <= markerHitBox / 2) {
        return i
      }
      continue
    }
    if ("ink" in item) {
      if (Math.max(dx, dy) <= markerHitBox / 2) {
        return i
      }
    } else if (item.shape === "diamond") {
      if (dx + dy <= diamondRadius) {
        return i
      }
    } else if (Math.max(dx, dy) <= squareSide / 2) {
      return i
    }
  }
  return -1
}

const isActiveMarker = (marker: PlotMarker): boolean => Boolean(marker.dropLines || marker.guide)

export const drawCartesianPlane = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  font: string | null,
  curves: readonly PlotCurve[],
  handles: readonly PlotHandle[],
  lines: readonly PlotLine[],
  markers: readonly PlotMarker[],
): void => {
  drawGrid(ctx, grid, theme)
  drawAxis(ctx, grid, theme)
  if (font !== null) {
    drawAxisLabels(ctx, grid, theme, font)
  }
  for (const curve of curves) {
    if (curve.dashed) {
      drawCurve(ctx, grid, theme, curve)
    }
  }
  for (const line of lines) {
    drawLine(ctx, grid, theme, line)
  }
  for (const curve of curves) {
    if (!curve.dashed) {
      drawCurve(ctx, grid, theme, curve)
    }
  }
  for (const marker of markers) {
    if (isActiveMarker(marker)) {
      continue
    }
    drawMarker(ctx, grid, theme, marker)
    if (font !== null) {
      drawLabel(ctx, grid, theme, marker)
    }
  }
  for (const handle of handles) {
    drawHandle(ctx, grid, theme, handle)
  }
  for (const marker of markers) {
    if (!isActiveMarker(marker)) {
      continue
    }
    if (marker.dropLines) {
      drawDropLines(ctx, grid, theme, marker)
    }
    if (marker.guide) {
      drawGuide(ctx, grid, theme, marker)
    }
    drawMarker(ctx, grid, theme, marker)
    if (font !== null) {
      drawLabel(ctx, grid, theme, marker)
    }
  }
}
