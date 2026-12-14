import { unscaledUnitSize } from "./constants"

export type VisibleRange = { minX: number; maxX: number; minY: number; maxY: number }

export const computeVisibleRange = (
  width: number,
  height: number,
  center: [number, number],
  scale: number,
): VisibleRange | null => {
  if (width === 0 || height === 0) {
    return null
  }
  const [x, y] = center
  const pxPerUnit = unscaledUnitSize / scale
  const centerX = Math.floor(width / 2)
  const centerY = Math.floor(height / 2)
  return {
    minX: x - centerX / pxPerUnit,
    maxX: x + (width - centerX) / pxPerUnit,
    minY: y - (height - centerY) / pxPerUnit,
    maxY: y + centerY / pxPerUnit,
  }
}
