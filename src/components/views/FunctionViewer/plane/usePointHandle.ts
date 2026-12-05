import { useSetAtom } from "jotai"
import { useRef } from "react"

import { useQueryParam } from "#src/components/router/queryParamAtom"
import type { PlotHandleMouseHandlers } from "#src/components/views/CartesianPlane/draw/drawCartesianPlane"

import { quantize } from "../sections/PointsSection/format"
import { pParam } from "../state/queryParams"
import { pDraggingAtom } from "../state/state"

export const usePointHandle = (): PlotHandleMouseHandlers => {
  const [p, setP, flushP] = useQueryParam(pParam)
  const setPDragging = useSetAtom(pDraggingAtom)
  const grabRef = useRef(0)

  return {
    onPointerDown: (_e, point) => {
      grabRef.current = p - point.x
      setPDragging(true)
    },
    onDrag: (_e, point) => {
      setP(quantize(point.x + grabRef.current))
    },
    onPointerUp: () => {
      setPDragging(false)
      flushP()
    },
  }
}
