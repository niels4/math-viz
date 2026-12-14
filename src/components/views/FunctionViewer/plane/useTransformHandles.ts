import { useSetAtom } from "jotai"
import { useRef } from "react"

import { useParam } from "#src/components/router/queryParamAtom"
import type { PlotHandle, PlotPoint } from "#src/components/views/CartesianPlane/draw/drawCartesianPlane"

import { baseFunctions, unitX } from "../state/baseFunctions"
import { useFunctionViewerParams } from "../state/paramsContext"
import { hoverAtom, scrubModeAtoms } from "../state/state"
import { type Transform, unitPoint } from "./transformCurves"

export const useTransformHandles = (shown: Transform): PlotHandle[] => {
  const params = useFunctionViewerParams()
  const [func] = useParam(params.func)
  const [a, setA, flushA] = useParam(params.a)
  const [b, setB, flushB] = useParam(params.b)
  const [h, setH, flushH] = useParam(params.h)
  const [k, setK, flushK] = useParam(params.k)
  const setHover = useSetAtom(hoverAtom)
  const setAMode = useSetAtom(scrubModeAtoms.a)
  const setBMode = useSetAtom(scrubModeAtoms.b)
  const setHMode = useSetAtom(scrubModeAtoms.h)
  const setKMode = useSetAtom(scrubModeAtoms.k)

  const grabRef = useRef<PlotPoint>({ x: 0, y: 0 })

  const g = baseFunctions[func]
  const u = unitX[func]
  const unit = unitPoint(g, u, shown)
  const realUnit = unitPoint(g, u, { a, b, h, k })

  const shiftHandle: PlotHandle = {
    point: { x: shown.h, y: shown.k },
    shape: "diamond",
    handlers: {
      onHover: () => setHover(["h", "k"], true),
      onHoverEnd: () => setHover(["h", "k"], false),
      onPointerDown: (_e, point) => {
        grabRef.current = { x: h - point.x, y: k - point.y }
        setHMode("coarse")
        setKMode("coarse")
      },
      onDrag: (_e, point) => {
        setH(point.x + grabRef.current.x)
        setK(point.y + grabRef.current.y)
      },
      onPointerUp: () => {
        setHMode(null)
        setKMode(null)
        flushH()
        flushK()
      },
    },
  }

  const scaleHandle: PlotHandle = {
    point: unit,
    shape: "square",
    handlers: {
      onHover: () => setHover(["a", "b"], true),
      onHoverEnd: () => setHover(["a", "b"], false),
      onPointerDown: (_e, point) => {
        grabRef.current = { x: realUnit.x - point.x, y: realUnit.y - point.y }
        setAMode("coarse")
        setBMode("coarse")
      },
      onDrag: (_e, point) => {
        setB((point.x + grabRef.current.x - h) / u)
        setA((point.y + grabRef.current.y - k) / g(u))
      },
      onPointerUp: () => {
        setAMode(null)
        setBMode(null)
        flushA()
        flushB()
      },
    },
  }

  return [shiftHandle, scaleHandle]
}
