import type { RefObject } from "react"

import { useResizeObserver } from "#src/components/hooks/useResizeObserver"

export type DesignSize = { width: number; height: number }

export const useFitScale = (
  ref: RefObject<HTMLElement | null>,
  wide: DesignSize,
  stackedDesign: DesignSize,
): { fit: number; stacked: boolean } => {
  const { width, height } = useResizeObserver(ref)
  if (width === 0 || height === 0) {
    return { fit: 1, stacked: false }
  }
  const stacked = height > width && width < wide.width
  const design = stacked ? stackedDesign : wide
  const fit = Math.min(1, width / design.width, height / design.height)
  return { fit, stacked }
}
