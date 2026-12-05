import { useAtomValue } from "jotai"
import { useRef, useState } from "react"

import { ResetIcon } from "#src/components/icons/ResetIcon"
import { useQueryParam } from "#src/components/router/queryParamAtom"
import { ArrowKey, Key, Tip } from "#src/components/ui/Tip"
import type { PlotPoint } from "#src/components/views/CartesianPlane/draw/drawCartesianPlane"
import { visibleRangeAtom, type VisibleRange } from "#src/components/views/CartesianPlane/state"
import { formatChange, formatNumber } from "#src/util/format"

import { transformed } from "../../plane/transformCurves"
import { baseFunctions } from "../../state/baseFunctions"
import { aParam, bParam, funcParam, hParam, kParam, pParam } from "../../state/queryParams"
import { mobileAtom } from "../../state/state"
import { useResetAll } from "../../state/useResetAll"
import { readoutSlots } from "./format"
import { PointMark } from "./PointMark"
import { PointReadout } from "./PointReadout"
import { PointSlider } from "./PointSlider"
import { useMovedBy } from "./useMovedBy"
import { XField, type XFieldState } from "./XField"

import style from "./PRow.module.css"

type OffSide = "above" | "below" | "left" | "right"

const SIDE_LABEL: Record<OffSide, string> = {
  above: "above the view",
  below: "below the view",
  left: "left of the view",
  right: "right of the view",
}

const offSide = (point: PlotPoint, range: VisibleRange | null): OffSide | null => {
  if (range === null) {
    return null
  }
  const overX = point.x < range.minX ? range.minX - point.x : point.x > range.maxX ? point.x - range.maxX : 0
  const overY = point.y < range.minY ? range.minY - point.y : point.y > range.maxY ? point.y - range.maxY : 0
  if (overX === 0 && overY === 0) {
    return null
  }
  if (overY >= overX) {
    return point.y > range.maxY ? "above" : "below"
  }
  return point.x < range.minX ? "left" : "right"
}

const ARROW_PROPS: Record<OffSide, { width: number; height: number; d: string }> = {
  above: { width: 10, height: 9, d: "M5 0L10 9H0Z" },
  below: { width: 10, height: 9, d: "M0 0H10L5 9Z" },
  left: { width: 9, height: 10, d: "M9 0V10L0 5Z" },
  right: { width: 9, height: 10, d: "M0 0L9 5L0 10Z" },
}

const OffArrow = ({ side }: { side: OffSide }) => {
  const { width, height, d } = ARROW_PROPS[side]
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

export const PRow = () => {
  const [func] = useQueryParam(funcParam)
  const [a] = useQueryParam(aParam)
  const [b] = useQueryParam(bParam)
  const [h] = useQueryParam(hParam)
  const [k] = useQueryParam(kParam)
  const [p, setP, flushP] = useQueryParam(pParam)

  const range = useAtomValue(visibleRangeAtom)
  const mobile = useAtomValue(mobileAtom)
  const { changed, resetAll } = useResetAll()

  const y = transformed(baseFunctions[func], { a, b, h, k })(p)
  const moved = useMovedBy(p, y)
  const side = offSide({ x: p, y }, range)
  const slots = readoutSlots(range)

  const sliderRef = useRef<HTMLDivElement | null>(null)
  const fieldRef = useRef<HTMLInputElement | null>(null)
  const [fieldState, setFieldState] = useState<XFieldState>({
    editing: false,
    invalid: false,
    startValue: p,
  })

  const handleCommit = (next: number) => {
    setP(next, { flush: true })
    flushP()
  }

  const handleRevert = (startValue: number) => {
    setP(startValue, { flush: true })
    flushP()
  }

  return (
    <div className={style.point}>
      <div className={style.head}>
        <PointMark />
        <var className={style.letter}>P</var>
        {side !== null && (
          <span className={style.off_mark}>
            <OffArrow side={side} />
          </span>
        )}
        <span className={style.role_slot}>
          {moved !== null && (
            <span className={style.moved}>
              <span className={style.moved_label}>moved</span>
              <span className={style.moved_value}>{formatChange(moved)}</span>
            </span>
          )}
          <span className={style.role} data-off={side ?? undefined}>
            {side === null ? "pinned" : SIDE_LABEL[side]}
          </span>
        </span>
        {mobile ? (
          changed && (
            <button type="button" className={style.reset_all} onClick={resetAll}>
              <ResetIcon />
              Reset all
            </button>
          )
        ) : (
          <PointReadout
            x={p}
            y={y}
            slots={slots}
            xField={
              <XField
                value={p}
                inputRef={fieldRef}
                onChange={(next) => setP(next)}
                onCommit={handleCommit}
                onRevert={handleRevert}
                onStateChange={setFieldState}
                onDone={() => sliderRef.current?.focus()}
              />
            }
          />
        )}
      </div>
      <PointSlider trackRef={sliderRef} onOpenField={() => fieldRef.current?.focus()} />
      {!mobile && fieldState.editing && (
        <Tip className={style.tip} tone={fieldState.invalid ? "error" : undefined}>
          {fieldState.invalid ? (
            <>
              <span>Type a number such as 1.5 ·</span>
              <Key>Esc</Key>
              <span>{`puts back ${formatNumber(fieldState.startValue)}`}</span>
            </>
          ) : (
            <>
              <Key>Enter</Key>
              <span>apply ·</span>
              <ArrowKey dir="up" />
              <ArrowKey dir="down" />
              <span>nudge 0.01</span>
            </>
          )}
        </Tip>
      )}
    </div>
  )
}
