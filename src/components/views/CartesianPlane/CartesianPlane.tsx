import { useSetAtom } from "jotai"
import { useCallback, useEffect, useMemo, useRef, type PointerEvent, type ReactNode } from "react"

import { useResizeObserver } from "#src/components/hooks/useResizeObserver"
import { useQueryParam } from "#src/components/router/queryParamAtom"
import { useAppTheme } from "#src/state/useAppTheme"

import { labelMargin, planeFont } from "./constants"
import {
  drawCartesianPlane,
  type PlotCurve,
  type PlotHandle,
  type PlotLine,
  type PlotMarker,
  type PlotPoint,
} from "./draw/drawCartesianPlane"
import { drawScaleLegend } from "./draw/drawScaleLegend"
import { layoutGrid } from "./draw/grid"
import { useCamera } from "./hooks/useCamera"
import { useMouseHandles } from "./hooks/useMouseHandles"
import { useCanvasFont, useUpdateCanvas } from "./hooks/useUpdateCanvas"
import { HtmlOverlay } from "./HtmlOverlay"
import { centerParam, scaleParam } from "./queryParams"
import { planeSizeAtom } from "./state"

import style from "./CartesianPlane.module.css"

const drawPlane: typeof drawCartesianPlane = (ctx, grid, theme, font, curves, handles, lines, markers) => {
  drawCartesianPlane(ctx, grid, theme, font, curves, handles, lines, markers)
  drawScaleLegend(ctx, grid, theme, font)
}

export const CartesianPlane = ({
  curves,
  handles,
  lines,
  markers,
  onHoverPoint,
  overlay,
}: {
  curves: readonly PlotCurve[]
  handles: readonly PlotHandle[]
  lines: readonly PlotLine[]
  markers: readonly PlotMarker[]
  onHoverPoint?: ((point: PlotPoint | null) => void) | undefined
  overlay?: ReactNode
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { width, height } = useResizeObserver(canvasRef)
  const setPlaneSize = useSetAtom(planeSizeAtom)
  const [center, setCenter, flushCenter] = useQueryParam(centerParam)
  const [scale, setScale, flushScale] = useQueryParam(scaleParam)
  const { themeVars } = useAppTheme()
  const font = useCanvasFont(planeFont)

  useEffect(() => {
    setPlaneSize({ width, height })
  }, [setPlaneSize, width, height])

  const flushCamera = useCallback(() => {
    flushCenter()
    flushScale()
  }, [flushCenter, flushScale])

  const grid = useMemo(
    () => layoutGrid(width, height, center, scale, labelMargin),
    [width, height, center, scale],
  )

  useUpdateCanvas(canvasRef, drawPlane, grid, themeVars, font, curves, handles, lines, markers)

  const interactiveItems = useMemo(() => [...handles, ...markers], [handles, markers])
  const { hovering, dragging, onPointerMove, onPointerDown, onPointerLeave } = useMouseHandles(
    grid,
    interactiveItems,
    onHoverPoint,
  )
  const panning = useCamera(canvasRef, center, setCenter, scale, setScale, flushCamera, dragging)

  useEffect(() => {
    if (panning) {
      onHoverPoint?.(null)
    }
  }, [panning, onHoverPoint])

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!panning) {
      onPointerMove(e)
    }
  }

  const cursor = dragging || panning ? "grab-active" : hovering ? "grab-hover" : "pan"

  return (
    <div className={style.wrapper}>
      <canvas
        ref={canvasRef}
        className={style.cartesian_plane}
        data-cursor={cursor}
        onPointerMove={handlePointerMove}
        onPointerDown={onPointerDown}
        onPointerLeave={onPointerLeave}
      />
      <HtmlOverlay>{overlay}</HtmlOverlay>
    </div>
  )
}
