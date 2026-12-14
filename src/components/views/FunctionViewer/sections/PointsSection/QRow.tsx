import { useAtomValue } from "jotai"

import { useParam } from "#src/components/router/queryParamAtom"

import { transformed } from "../../plane/transformCurves"
import { baseFunctions } from "../../state/baseFunctions"
import { useFunctionViewerParams } from "../../state/paramsContext"
import { qXAtom, visibleRangeAtom } from "../../state/state"
import { readoutSlots } from "./format"
import { PointMark } from "./PointMark"
import { PointReadout } from "./PointReadout"

import style from "./PRow.module.css"

export const QRow = () => {
  const qX = useAtomValue(qXAtom)
  const params = useFunctionViewerParams()
  const [func] = useParam(params.func)
  const [a] = useParam(params.a)
  const [b] = useParam(params.b)
  const [h] = useParam(params.h)
  const [k] = useParam(params.k)
  const range = useAtomValue(visibleRangeAtom)

  const y = qX === null ? null : transformed(baseFunctions[func], { a, b, h, k })(qX)
  const slots = readoutSlots(range)

  return (
    <div className={style.point}>
      <div className={style.head}>
        <PointMark shape="ring" />
        <var className={style.letter}>Q</var>
        <span className={style.role_slot}>
          <span className={style.role}>{qX === null ? "point at the plane" : "follows your pointer"}</span>
        </span>
        <PointReadout x={qX} y={y} slots={slots} />
      </div>
    </div>
  )
}
