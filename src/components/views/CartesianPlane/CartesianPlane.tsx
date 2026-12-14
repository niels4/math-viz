import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react"

import { useResizeObserver } from "#src/components/hooks/useResizeObserver"
import { localParam, useParam, type ParamDef } from "#src/components/router/queryParamAtom"
import { useAppTheme } from "#src/state/useAppTheme"

import { defaultCenter, defaultScale, labelMargin, planeFont } from "./constants"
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
import { computeVisibleRange, type VisibleRange } from "./state"

import style from "./CartesianPlane.module.css"

const drawPlane: typeof drawCartesianPlane = (ctx, grid, theme, font, curves, handles, lines, markers) => {
  drawCartesianPlane(ctx, grid, theme, font, curves, handles, lines, markers)
  drawScaleLegend(ctx, grid, theme, font)
}

export type CameraParams = {
  center: ParamDef<[number, number]>
  scale: ParamDef<number>
}

export const CartesianPlane = ({
  camera,
  onVisibleRangeChange,
  curves,
  handles,
  lines,
  markers,
  onHoverPoint,
  overlay,
}: {
  camera?: CameraParams | undefined
  onVisibleRangeChange?: ((range: VisibleRange | null) => void) | undefined
  curves: readonly PlotCurve[]
  handles: readonly PlotHandle[]
  lines: readonly PlotLine[]
  markers: readonly PlotMarker[]
  onHoverPoint?: ((point: PlotPoint | null) => void) | undefined
  overlay?: ReactNode
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { width, height } = useResizeObserver(canvasRef)
  const [fallbackCamera] = useState<CameraParams>(() => ({
    center: localParam(defaultCenter),
    scale: localParam(defaultScale),
  }))

  const activeCamera = camera ?? fallbackCamera
  const [center, setCenter, flushCenter] = useParam(activeCamera.center)
  const [scale, setScale, flushScale] = useParam(activeCamera.scale)

  const flushCamera = useCallback(() => {
    flushCenter()
    flushScale()
  }, [flushCenter, flushScale])

  const { themeVars } = useAppTheme()
  const font = useCanvasFont(planeFont)

  const visibleRange = useMemo(
    () => computeVisibleRange(width, height, center, scale),
    [width, height, center, scale],
  )

  useEffect(() => {
    onVisibleRangeChange?.(visibleRange)
  }, [onVisibleRangeChange, visibleRange])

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

  const isMoved =
    !activeCamera.center.equals(center, activeCamera.center.defaultValue) ||
    !activeCamera.scale.equals(scale, activeCamera.scale.defaultValue)

  const resetView = useCallback(() => {
    setCenter(activeCamera.center.defaultValue, { flush: true })
    setScale(activeCamera.scale.defaultValue, { flush: true })
  }, [setCenter, setScale, activeCamera])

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
      <HtmlOverlay isMoved={isMoved} onReset={resetView}>
        {overlay}
      </HtmlOverlay>
    </div>
  )
}
