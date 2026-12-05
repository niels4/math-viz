import type { ThemeVars } from "#src/state/useAppTheme"

import { unscaledUnitSize } from "../constants"
import type { GridLayout } from "./grid"

const scaleWindowRight = 11
const scaleWindowBottom = 11
const scaleWindowPaddingX = 14
const scaleWindowPaddingY = 8
const scaleWindowRadius = 4
const scaleLabelGap = 8
const scaleLabelLineHeight = 18
const scaleLegendHeight = 5
const scaleWindowHeight = scaleLabelLineHeight + scaleWindowPaddingY * 2

type ParsedShadow = {
  color: string
  x: number
  y: number
  blur: number
}

const colorFirstShadowRe = /^(.+?)\s+(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px/
const offsetFirstShadowRe = /^(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px\s+(.+)$/

const parseShadow = (raw: string): ParsedShadow => {
  const trimmed = raw.trim()
  const colorFirst = colorFirstShadowRe.exec(trimmed)
  if (colorFirst && colorFirst[1] && colorFirst[2] && colorFirst[3] && colorFirst[4]) {
    return {
      color: colorFirst[1].trim(),
      x: Number(colorFirst[2]),
      y: Number(colorFirst[3]),
      blur: Number(colorFirst[4]),
    }
  }
  const offsetFirst = offsetFirstShadowRe.exec(trimmed)
  if (offsetFirst && offsetFirst[1] && offsetFirst[2] && offsetFirst[3] && offsetFirst[4]) {
    return {
      color: offsetFirst[4].trim(),
      x: Number(offsetFirst[1]),
      y: Number(offsetFirst[2]),
      blur: Number(offsetFirst[3]),
    }
  }
  return { color: "transparent", x: 0, y: 0, blur: 0 }
}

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

export const drawScaleLegend = (
  ctx: CanvasRenderingContext2D,
  grid: GridLayout,
  theme: ThemeVars,
  font: string | null,
): void => {
  if (font === null) {
    return
  }

  const text = `${grid.scale.toFixed(2)} u`
  ctx.save()
  ctx.font = font
  const textWidth = ctx.measureText(text).width
  const boxWidth = scaleWindowPaddingX * 2 + unscaledUnitSize + scaleLabelGap + textWidth
  const x = grid.width - scaleWindowRight - boxWidth
  const y = grid.height - scaleWindowBottom - scaleWindowHeight

  const dpr = typeof ctx.getTransform === "function" ? ctx.getTransform().a || 1 : 1
  const shadow = parseShadow(theme.shadowCard)

  roundedRectPath(ctx, x, y, boxWidth, scaleWindowHeight, scaleWindowRadius)
  ctx.shadowColor = shadow.color
  ctx.shadowOffsetX = shadow.x * dpr
  ctx.shadowOffsetY = shadow.y * dpr
  ctx.shadowBlur = shadow.blur * dpr
  ctx.fillStyle = theme.background
  ctx.fill()

  ctx.shadowColor = "transparent"
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  ctx.strokeStyle = theme.chartGrid
  ctx.lineWidth = 1
  ctx.stroke()

  const bracketX = x + scaleWindowPaddingX
  const bracketTop = y + (scaleWindowHeight - scaleLegendHeight) / 2
  const bracketBottom = bracketTop + scaleLegendHeight
  ctx.strokeStyle = theme.foreground
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(bracketX, bracketTop)
  ctx.lineTo(bracketX, bracketBottom)
  ctx.lineTo(bracketX + unscaledUnitSize, bracketBottom)
  ctx.lineTo(bracketX + unscaledUnitSize, bracketTop)
  ctx.stroke()

  ctx.fillStyle = theme.foregroundMuted
  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  ctx.fillText(text, bracketX + unscaledUnitSize + scaleLabelGap, y + scaleWindowHeight / 2)

  ctx.restore()
}
