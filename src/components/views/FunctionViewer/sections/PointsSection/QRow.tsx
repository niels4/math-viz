import { useAtomValue } from "jotai"

import { useQueryParam } from "#src/components/router/queryParamAtom"
import { visibleRangeAtom } from "#src/components/views/CartesianPlane/state"

import { transformed } from "../../plane/transformCurves"
import { baseFunctions } from "../../state/baseFunctions"
import { aParam, bParam, funcParam, hParam, kParam } from "../../state/queryParams"
import { qXAtom } from "../../state/state"
import { readoutSlots } from "./format"
import { PointMark } from "./PointMark"
import { PointReadout } from "./PointReadout"

import style from "./PRow.module.css"

export const QRow = () => {
  const qX = useAtomValue(qXAtom)
  const [func] = useQueryParam(funcParam)
  const [a] = useQueryParam(aParam)
  const [b] = useQueryParam(bParam)
  const [h] = useQueryParam(hParam)
  const [k] = useQueryParam(kParam)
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
