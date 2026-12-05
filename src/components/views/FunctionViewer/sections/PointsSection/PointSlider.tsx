import { useAtomValue, useSetAtom } from "jotai"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react"

import { useResizeObserver } from "#src/components/hooks/useResizeObserver"
import { useQueryParam } from "#src/components/router/queryParamAtom"
import { clamp } from "#src/components/views/CartesianPlane/draw/grid"
import { visibleRangeAtom } from "#src/components/views/CartesianPlane/state"
import { formatNumber } from "#src/util/format"
import { selectNothingUntilRelease } from "#src/util/pointer/selectNothing"

import { pParam } from "../../state/queryParams"
import { pDraggingAtom } from "../../state/state"
import { QUANTUM, quantize } from "./format"
import { PointMark } from "./PointMark"

import style from "./PointSlider.module.css"

const PAD = 9
const MIN_WIDTH = PAD * 2
const STEP = 0.1
const COARSE_STEP = 1
const RANGE_EPS = 1e-9

const roundPx = (px: number): number => Math.round(px * 100) / 100

export const PointSlider = ({
  trackRef,
  onOpenField,
}: {
  trackRef?: RefObject<HTMLDivElement | null> | undefined
  onOpenField?: (() => void) | undefined
}) => {
  const internalRef = useRef<HTMLDivElement | null>(null)
  const ref = trackRef ?? internalRef
  const { width } = useResizeObserver(ref)

  const [value, setValue, flushValue] = useQueryParam(pParam)
  const setPDragging = useSetAtom(pDraggingAtom)
  const range = useAtomValue(visibleRangeAtom)

  const [dragging, setDragging] = useState(false)
  const activePointerRef = useRef<number | null>(null)

  const minX = range?.minX
  const maxX = range?.maxX
  const span = minX !== undefined && maxX !== undefined ? maxX - minX : 0
  const low = minX !== undefined ? quantize(Math.ceil((minX - RANGE_EPS) / QUANTUM) * QUANTUM) : undefined
  const high = maxX !== undefined ? quantize(Math.floor((maxX + RANGE_EPS) / QUANTUM) * QUANTUM) : undefined
  const parked =
    minX !== undefined && maxX !== undefined ? (value < minX ? "left" : value > maxX ? "right" : null) : null

  const usable = width > MIN_WIDTH && minX !== undefined && maxX !== undefined && span > 0
  const run = width - MIN_WIDTH
  const thumbX = usable ? roundPx(PAD + ((clamp(value, minX, maxX) - minX) / span) * run) : PAD
  const showZero = usable && minX <= 0 && maxX >= 0
  const zeroX = showZero ? roundPx(PAD + (-minX / span) * run) : null

  const valueAtClientX = (clientX: number, el: HTMLDivElement): number | null => {
    if (!usable || low === undefined || high === undefined) {
      return null
    }
    const left = el.getBoundingClientRect().left
    const t = clamp((clientX - left - PAD) / run, 0, 1)
    return quantize(clamp(minX + t * span, low, high))
  }

  const endDrag = useCallback(() => {
    if (activePointerRef.current === null) {
      return
    }
    activePointerRef.current = null
    setDragging(false)
    setPDragging(false)
    flushValue()
  }, [flushValue, setPDragging])

  useEffect(() => {
    if (!dragging) {
      return
    }
    window.addEventListener("blur", endDrag)
    return () => {
      window.removeEventListener("blur", endDrag)
    }
  }, [dragging, endDrag])

  useEffect(
    () => () => {
      if (activePointerRef.current !== null) {
        activePointerRef.current = null
        setPDragging(false)
      }
    },
    [setPDragging],
  )

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !usable) {
      return
    }
    e.preventDefault()
    activePointerRef.current = e.pointerId
    setDragging(true)
    setPDragging(true)
    selectNothingUntilRelease(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    const next = valueAtClientX(e.clientX, e.currentTarget)
    if (next !== null) {
      setValue(next)
    }
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) {
      return
    }
    const next = valueAtClientX(e.clientX, e.currentTarget)
    if (next !== null) {
      setValue(next)
    }
  }

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current === e.pointerId) {
      endDrag()
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault()
      const step = e.shiftKey ? COARSE_STEP : STEP
      setValue(quantize(value + step))
      return
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault()
      const step = e.shiftKey ? COARSE_STEP : STEP
      setValue(quantize(value - step))
      return
    }
    if (e.key === "Home" && low !== undefined) {
      e.preventDefault()
      setValue(low)
      return
    }
    if (e.key === "End" && high !== undefined) {
      e.preventDefault()
      setValue(high)
      return
    }
    if (e.key === "Enter") {
      e.preventDefault()
      onOpenField?.()
    }
  }

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="x of P"
      aria-valuemin={low}
      aria-valuemax={high}
      aria-valuenow={value}
      aria-valuetext={formatNumber(value)}
      className={style.track}
      data-parked={parked ?? undefined}
      data-dragging={dragging ? "" : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      onKeyDown={handleKeyDown}
    >
      {width > MIN_WIDTH && (
        <svg className={style.marks} width={width} height={20} aria-hidden="true">
          <path className={style.line} d={`M${PAD} 10H${roundPx(width - PAD)}`} />
          {zeroX !== null && <path className={style.zero} d={`M${zeroX} 5V15`} />}
        </svg>
      )}
      <span className={style.thumb} style={{ left: `${thumbX}px` }}>
        <PointMark parked={parked !== null} />
      </span>
      <span
        className={style.tip}
        aria-hidden="true"
        style={{ "--x": `${thumbX}px`, "--w": `${width}px` } as CSSProperties}
      >
        {parked === "left" && (
          <svg width="7" height="10" viewBox="0 0 7 10" fill="currentColor" aria-hidden="true">
            <path d="M7 0L0 5L7 10Z" />
          </svg>
        )}
        <var>x</var>
        <span className={style.tip_value}>{`= ${formatNumber(value)}`}</span>
        {parked === "right" && (
          <svg width="7" height="10" viewBox="0 0 7 10" fill="currentColor" aria-hidden="true">
            <path d="M0 0L7 5L0 10Z" />
          </svg>
        )}
      </span>
    </div>
  )
}
