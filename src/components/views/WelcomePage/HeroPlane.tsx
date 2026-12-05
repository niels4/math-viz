import { useMemo, useRef } from "react"

import { useResizeObserver } from "#src/components/hooks/useResizeObserver"
import { labelMargin, planeFont } from "#src/components/views/CartesianPlane/constants"
import {
  drawCartesianPlane,
  type PlotHandle,
  type PlotLine,
  type PlotMarker,
} from "#src/components/views/CartesianPlane/draw/drawCartesianPlane"
import { layoutGrid } from "#src/components/views/CartesianPlane/draw/grid"
import { usePlotCurves } from "#src/components/views/CartesianPlane/hooks/usePlotCurves"
import { useCanvasFont, useUpdateCanvas } from "#src/components/views/CartesianPlane/hooks/useUpdateCanvas"
import { centerParam, scaleParam } from "#src/components/views/CartesianPlane/queryParams"
import { transformCurves } from "#src/components/views/FunctionViewer/plane/transformCurves"
import { baseFunctions } from "#src/components/views/FunctionViewer/state/baseFunctions"
import { useAppTheme } from "#src/state/useAppTheme"

import { useWelcomeLoop } from "./useWelcomeLoop"

import style from "./WelcomePage.module.css"

const noHandles: readonly PlotHandle[] = []
const noLines: readonly PlotLine[] = []
const noMarkers: readonly PlotMarker[] = []

export const HeroPlane = () => {
  const ref = useRef<HTMLCanvasElement>(null)
  const { width, height } = useResizeObserver(ref)
  const { themeVars } = useAppTheme()
  const font = useCanvasFont(planeFont)
  const { func, a, k, b, h } = useWelcomeLoop()

  const baseCurves = usePlotCurves(baseFunctions[func])
  const curves = useMemo(() => transformCurves(baseCurves, { a, k, b, h }), [baseCurves, a, k, b, h])
  const grid = useMemo(
    () => layoutGrid(width, height, centerParam.defaultValue, scaleParam.defaultValue, labelMargin),
    [width, height],
  )

  useUpdateCanvas(ref, drawCartesianPlane, grid, themeVars, font, curves, noHandles, noLines, noMarkers)

  return <canvas ref={ref} className={style.hero_plane} />
}
