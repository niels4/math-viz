import { useEffect, useState, type RefObject } from "react"

import { useDevicePixelRatio } from "#src/components/hooks/useDevicePixelRatio"
import { useHotReload } from "#src/components/hooks/useHotReload"
import type { ThemeVars } from "#src/state/useAppTheme"

import { labelLetterFont, labelNumberFont } from "../constants"
import type {
  drawCartesianPlane,
  PlotCurve,
  PlotHandle,
  PlotLine,
  PlotMarker,
} from "../draw/drawCartesianPlane"
import type { GridLayout } from "../draw/grid"

const canvasContextOptions: CanvasRenderingContext2DSettings = { colorSpace: "display-p3" }

export const useCanvasFont = (font: string): string | null => {
  const [loadedFont, setLoadedFont] = useState<string | null>(null)

  useEffect(() => {
    if (typeof document === "undefined" || !document.fonts || typeof document.fonts.load !== "function") {
      return
    }
    let cancelled = false
    void Promise.allSettled([
      document.fonts.load(font),
      document.fonts.load(labelLetterFont),
      document.fonts.load(labelNumberFont),
    ]).then(() => {
      if (!cancelled) {
        setLoadedFont(font)
      }
    })
    return () => {
      cancelled = true
    }
  }, [font])

  return loadedFont === font ? loadedFont : null
}

export const useUpdateCanvas = (
  ref: RefObject<HTMLCanvasElement | null>,
  drawPlane: typeof drawCartesianPlane,
  grid: GridLayout,
  theme: ThemeVars,
  font: string | null,
  curves: readonly PlotCurve[],
  handles: readonly PlotHandle[],
  lines: readonly PlotLine[],
  markers: readonly PlotMarker[],
): void => {
  const dpr = useDevicePixelRatio()
  const draw = useHotReload(drawPlane)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) {
      return
    }
    const ctx = canvas.getContext("2d", canvasContextOptions)
    if (!ctx) {
      return
    }
    canvas.width = Math.max(1, Math.round(grid.width * dpr))
    canvas.height = Math.max(1, Math.round(grid.height * dpr))
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, grid.width, grid.height)
    draw(ctx, grid, theme, font, curves, handles, lines, markers)
  }, [ref, draw, grid, dpr, theme, font, curves, handles, lines, markers])
}
