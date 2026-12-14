import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { useCallback, useMemo } from "react"

import { useParam } from "#src/components/router/queryParamAtom"
import { CartesianPlane } from "#src/components/views/CartesianPlane/CartesianPlane"
import type { PlotMarker, PlotPoint } from "#src/components/views/CartesianPlane/draw/drawCartesianPlane"
import { usePlotCurves } from "#src/components/views/CartesianPlane/hooks/usePlotCurves"
import { formatNumber } from "#src/util/format"

import { quantize } from "../sections/PointsSection/format"
import { baseFunctions, unitX } from "../state/baseFunctions"
import { useFunctionViewerParams } from "../state/paramsContext"
import { litAtom, pDraggingAtom, qXAtom, visibleRangeAtom } from "../state/state"
import { type Transform, transformCurves, transformed, transformLines } from "./transformCurves"
import { TransformTags } from "./TransformTags"
import { usePointHandle } from "./usePointHandle"
import { useShownTransform } from "./useShownTransform"
import { useTransformHandles } from "./useTransformHandles"

const coords = (point: PlotPoint): string => `(${formatNumber(point.x)}, ${formatNumber(point.y)})`

export const Plot = () => {
  const params = useFunctionViewerParams()
  const [func] = useParam(params.func)
  const [a] = useParam(params.a)
  const [b] = useParam(params.b)
  const [h] = useParam(params.h)
  const [k] = useParam(params.k)
  const [p] = useParam(params.p)
  const lit = useAtomValue(litAtom)
  const pDragging = useAtomValue(pDraggingAtom)
  const [qX, setQX] = useAtom(qXAtom)
  const setVisibleRange = useSetAtom(visibleRangeAtom)
  const camera = useMemo(
    () => ({ center: params.center, scale: params.scale }),
    [params.center, params.scale],
  )

  const shown: Transform = useShownTransform({ a, b, h, k })
  const base = baseFunctions[func]
  const curves = transformCurves(usePlotCurves(base), shown)
  const handles = useTransformHandles(shown)
  const lines = transformLines(lit, base, unitX[func], shown)
  const pHandlers = usePointHandle()

  const f = transformed(base, shown)
  const pPoint: PlotPoint = { x: p, y: f(p) }
  const markers: PlotMarker[] = [
    {
      point: pPoint,
      ink: "ordinal05",
      label: { name: "P", coords: coords(pPoint) },
      dropLines: pDragging,
      handlers: pHandlers,
    },
  ]

  if (qX !== null) {
    const qPoint: PlotPoint = { x: qX, y: f(qX) }
    markers.push({
      point: qPoint,
      ink: "ordinal02",
      shape: "ring",
      label: { name: "Q", coords: coords(qPoint) },
      dropLines: true,
      guide: true,
    })
  }

  const handleHoverPoint = useCallback(
    (point: PlotPoint | null) => {
      setQX(point === null ? null : quantize(point.x))
    },
    [setQX],
  )

  return (
    <CartesianPlane
      camera={camera}
      onVisibleRangeChange={setVisibleRange}
      curves={curves}
      handles={handles}
      lines={lines}
      markers={markers}
      onHoverPoint={handleHoverPoint}
      overlay={<TransformTags />}
    />
  )
}
