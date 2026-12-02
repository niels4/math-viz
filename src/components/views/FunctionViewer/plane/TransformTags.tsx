import cn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { useRef, type KeyboardEvent, type PointerEvent } from "react"

import { useQueryParam } from "#src/components/router/queryParamAtom.ts"
import { formatNumber } from "#src/util/format.ts"
import { selectNothingUntilRelease } from "#src/util/pointer/selectNothing.ts"

import { Tape } from "../sections/TransformSection/ScrubValue/Ruler.tsx"
import { nudged, scrubbed } from "../sections/TransformSection/ScrubValue/scrub.ts"
import rowStyle from "../sections/TransformSection/TransformRow.module.css"
import { transformParams } from "../state/queryParams.ts"
import { highlightAtoms, hoverAtom, mobileAtom, scrubModeAtoms, type TransformParam } from "../state/state.ts"
import style from "./TransformTags.module.css"

const names: Record<TransformParam, string> = {
  a: "y scale",
  b: "x scale",
  h: "x shift",
  k: "y shift",
}

const vertical: Record<TransformParam, boolean> = { a: true, k: true, b: false, h: false }

const DRAG_THRESHOLD = 3
const TAP_MS = 350
const TAP_PX = 12

type Press = {
  pointerId: number
  from: number
  start: number
  value: number
  dragging: boolean
}

const Tag = ({ param }: { param: TransformParam }) => {
  const isScale = param === "a" || param === "b"
  const urlParam = transformParams[param]
  const [value, setValue, flushValue] = useQueryParam(urlParam)
  const lit = useAtomValue(highlightAtoms[param])
  const setHover = useSetAtom(hoverAtom)
  const [mode, setMode] = useAtom(scrubModeAtoms[param])
  const press = useRef<Press | null>(null)
  const lastTap = useRef<{ at: number; x: number; y: number } | null>(null)

  const send = (next: number) => {
    const p = press.current
    if (p !== null && next !== p.value) {
      p.value = next
      setValue(next)
    }
  }

  const stop = () => {
    const p = press.current
    press.current = null
    if (p?.dragging === true) {
      setMode(null)
      flushValue()
    }
    return p
  }

  const reset = () => setValue(urlParam.defaultValue, { flush: true })

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) {
      return
    }
    press.current = {
      pointerId: e.pointerId,
      from: value,
      start: vertical[param] ? e.clientY : e.clientX,
      value,
      dragging: false,
    }
    selectNothingUntilRelease(e)
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
  }

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current
    if (p === null || e.pointerId !== p.pointerId) {
      return
    }
    if (e.buttons === 0) {
      stop()
      return
    }
    const at = vertical[param] ? e.clientY : e.clientX
    const along = vertical[param] ? p.start - at : at - p.start
    if (!p.dragging) {
      if (Math.abs(along) < DRAG_THRESHOLD) {
        return
      }
      p.dragging = true
      setMode("coarse")
    }
    send(scrubbed(p.from, along, isScale, "coarse"))
  }

  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (press.current?.pointerId !== e.pointerId) {
      return
    }
    if (stop()?.dragging === true) {
      return
    }
    const now = Date.now()
    const tap = lastTap.current
    if (tap !== null && now - tap.at < TAP_MS && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < TAP_PX) {
      lastTap.current = null
      reset()
    } else {
      lastTap.current = { at: now, x: e.clientX, y: e.clientY }
    }
  }

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown" && e.key !== "ArrowLeft" && e.key !== "ArrowRight") {
      return
    }
    e.preventDefault()
    const delta = e.key === "ArrowUp" || e.key === "ArrowRight" ? 0.1 : -0.1
    setValue(nudged(value, isScale, delta), { flush: true })
  }

  return (
    <div
      className={cn(rowStyle.ink, style.tag)}
      data-param={param}
      data-lit={lit ? "" : undefined}
      data-mode={mode ?? undefined}
      role="slider"
      tabIndex={0}
      aria-label={names[param]}
      aria-valuenow={value}
      aria-valuetext={formatNumber(value)}
      onPointerEnter={() => setHover([param], true)}
      onPointerLeave={() => setHover([param], false)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onDoubleClick={reset}
      onKeyDown={key}
    >
      <span className={style.chip} aria-hidden="true">
        <var>{param}</var>
      </span>
      <span className={style.value} aria-hidden="true">
        {formatNumber(value)}
      </span>
      {mode !== null && (
        <Tape className={style.tape} value={value} isScale={isScale} mode={mode} upright={vertical[param]} />
      )}
    </div>
  )
}

export const TransformTags = () => {
  const mobile = useAtomValue(mobileAtom)
  if (!mobile) {
    return null
  }
  return (
    <>
      <div className={style.tags_y}>
        <Tag param="k" />
        <Tag param="a" />
      </div>
      <div className={style.tags_x}>
        <Tag param="h" />
        <Tag param="b" />
      </div>
    </>
  )
}
