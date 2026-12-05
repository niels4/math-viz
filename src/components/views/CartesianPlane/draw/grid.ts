import { unscaledUnitSize } from "../constants"

const minGridPx = 20
const minLabelGap = 12
const labelGapX = 6
const labelGapY = 6
const labelEdgePad = 8
const eps = 1e-9
const onStepTolerance = 1e-6

export type GridSteps = { minor: number; major: number }
export type GridLine = { unit: number; px: number }
export type GridLayout = {
  width: number
  height: number
  scale: number
  steps: GridSteps
  pxPerUnit: number
  minorX: GridLine[]
  majorX: GridLine[]
  minorY: GridLine[]
  majorY: GridLine[]
  xOrigin: number | null
  yOrigin: number | null
  origin: [number, number]
}
export type GridLabel = { axis: "x" | "y"; text: string; right: number; top: number }

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v))

const clean = (n: number): number => {
  const value = Number(n.toPrecision(12))
  return value === 0 ? 0 : value
}

const step125 = (min: number): number => {
  const power = 10 ** Math.floor(Math.log10(min))
  for (const factor of [1, 2, 5, 10]) {
    const candidate = factor * power
    if (candidate >= min * (1 - eps)) {
      return clean(candidate)
    }
  }
  return clean(10 * power)
}

const onStep = (unit: number, step: number): boolean =>
  Math.abs(unit / step - Math.round(unit / step)) < onStepTolerance

export const layoutGrid = (
  width: number,
  height: number,
  center: [number, number],
  scale: number,
  margin = 0,
): GridLayout => {
  const pxPerUnit = unscaledUnitSize / scale
  const minor = step125(minGridPx / pxPerUnit)
  const major = step125(minor * 1.5)
  const [cx, cy] = center
  const centerX = Math.floor(width / 2)
  const centerY = Math.floor(height / 2)
  const screenX = (u: number) => centerX + (u - cx) * pxPerUnit
  const screenY = (u: number) => centerY - (u - cy) * pxPerUnit
  const origin: [number, number] = [screenX(0), screenY(0)]
  const xOrigin = origin[0] >= -margin && origin[0] <= width + margin ? origin[0] : null
  const yOrigin = origin[1] >= -margin && origin[1] <= height + margin ? origin[1] : null

  const minorX: GridLine[] = []
  const majorX: GridLine[] = []
  const minX = cx + (-margin - centerX) / pxPerUnit
  const maxX = cx + (width + margin - centerX) / pxPerUnit
  const iMinX = Math.ceil(minX / minor - eps)
  const iMaxX = Math.floor(maxX / minor + eps)
  for (let i = iMinX; i <= iMaxX; i++) {
    if (i === 0) {
      continue
    }
    const unit = clean(i * minor)
    const line: GridLine = { unit, px: screenX(unit) }
    if (onStep(unit, major)) {
      majorX.push(line)
    } else {
      minorX.push(line)
    }
  }

  const minorY: GridLine[] = []
  const majorY: GridLine[] = []
  const minY = cy - (height + margin - centerY) / pxPerUnit
  const maxY = cy - (-margin - centerY) / pxPerUnit
  const iMinY = Math.ceil(minY / minor - eps)
  const iMaxY = Math.floor(maxY / minor + eps)
  for (let i = iMinY; i <= iMaxY; i++) {
    if (i === 0) {
      continue
    }
    const unit = clean(i * minor)
    const line: GridLine = { unit, px: screenY(unit) }
    if (onStep(unit, major)) {
      majorY.push(line)
    } else {
      minorY.push(line)
    }
  }

  return {
    width,
    height,
    scale,
    steps: { minor, major },
    pxPerUnit,
    minorX,
    majorX,
    minorY,
    majorY,
    xOrigin,
    yOrigin,
    origin,
  }
}

const xLabelLines = (grid: GridLayout, measureWidth: (text: string) => number): GridLine[] => {
  const spacing = grid.steps.major * grid.pxPerUnit
  let widest = 0
  for (const line of grid.majorX) {
    if (line.px >= 0 && line.px <= grid.width) {
      widest = Math.max(widest, measureWidth(String(line.unit)))
    }
  }
  if (widest + minLabelGap <= spacing) {
    return grid.majorX
  }
  return grid.majorX.filter((line) => onStep(line.unit, grid.steps.major * 2))
}

export const layoutLabels = (
  grid: GridLayout,
  fontSize: number,
  measureWidth: (text: string) => number,
): GridLabel[] => {
  const labels: GridLabel[] = []
  const [originX, originY] = grid.origin
  const below = originY + labelGapY
  const above = originY - labelGapY - fontSize
  const xTop = clamp(
    below + fontSize <= grid.height - labelEdgePad ? below : above,
    labelEdgePad,
    grid.height - labelEdgePad - fontSize,
  )

  for (const line of xLabelLines(grid, measureWidth)) {
    labels.push({
      axis: "x",
      text: String(line.unit),
      right: line.px - labelGapX,
      top: xTop,
    })
  }

  if (grid.xOrigin !== null) {
    labels.push({
      axis: "x",
      text: "0",
      right: grid.xOrigin - labelGapX,
      top: xTop,
    })
  }

  let widestY = 0
  const yEntries = grid.majorY.map((line) => {
    const text = String(line.unit)
    const width = measureWidth(text)
    widestY = Math.max(widestY, width)
    return { line, text, width }
  })
  const roomLeft = originX - labelGapX - widestY >= labelEdgePad

  for (const { line, text, width } of yEntries) {
    const top = line.px + labelGapY
    if (Math.abs(top - xTop) < fontSize) {
      continue
    }
    const right = roomLeft
      ? Math.min(originX - labelGapX, grid.width - labelEdgePad)
      : clamp(originX + labelGapX, labelEdgePad, grid.width - labelEdgePad - width) + width
    labels.push({
      axis: "y",
      text,
      right,
      top,
    })
  }

  return labels
}
