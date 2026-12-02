import { useAtom, useAtomValue } from "jotai"

import type { PlotLabel, PlotPoint } from "#src/components/views/CartesianPlane/draw/drawCartesianPlane"

import { useQueryParam } from "#src/components/router/queryParamAtom.ts"
import { CartesianPlane } from "#src/components/views/CartesianPlane/CartesianPlane"
import { usePlotCurves } from "#src/components/views/CartesianPlane/hooks/usePlotCurves"
import { formatNumber } from "#src/util/format.ts"

import { quantize } from "../sections/PointsSection/format"
import { baseFunctions, unitX } from "../state/baseFunctions"
import { aParam, bParam, funcParam, hParam, kParam, pParam } from "../state/queryParams"
import { litAtom, pDraggingAtom, qXAtom } from "../state/state"
import { transformCurves, transformed, transformLines } from "./transformCurves"
import { TransformTags } from "./TransformTags"
import { usePointHandle } from "./usePointHandle"
import { useShownTransform } from "./useShownTransform"
import { useTransformHandles } from "./useTransformHandles"

const pointLabel = (name: string, { x, y }: PlotPoint): PlotLabel => ({
  name,
  coords: `(${formatNumber(x)}, ${formatNumber(y)})`,
})

export const Plot = () => {
  const [func] = useQueryParam(funcParam)
  const [a] = useQueryParam(aParam)
  const [b] = useQueryParam(bParam)
  const [h] = useQueryParam(hParam)
  const [k] = useQueryParam(kParam)
  const [p] = useQueryParam(pParam)
  const curves = usePlotCurves(baseFunctions[func])
  const shown = useShownTransform({ a, b, h, k })
  const lit = useAtomValue(litAtom)
  const pDragging = useAtomValue(pDraggingAtom)
  const [qX, setQX] = useAtom(qXAtom)
  const handles = useTransformHandles(func, shown)
  const pHandlers = usePointHandle()
  const f = transformed(baseFunctions[func], shown)
  const pPoint = { x: p, y: f(p) }
  const qPoint = qX === null ? null : { x: qX, y: f(qX) }

  return (
    <CartesianPlane
      curves={transformCurves(curves, shown)}
      handles={handles}
      lines={transformLines(lit, baseFunctions[func], unitX[func], shown)}
      markers={[
        {
          point: pPoint,
          ink: "ordinal05",
          label: pointLabel("P", pPoint),
          dropLines: pDragging,
          handlers: pHandlers,
        },
        ...(qPoint === null
          ? []
          : [
              {
                point: qPoint,
                ink: "ordinal02" as const,
                shape: "ring" as const,
                label: pointLabel("Q", qPoint),
                dropLines: true,
                guide: true,
              },
            ]),
      ]}
      onHoverPoint={(point) => setQX(point === null ? null : quantize(point.x))}
      overlay={<TransformTags />}
    />
  )
}
