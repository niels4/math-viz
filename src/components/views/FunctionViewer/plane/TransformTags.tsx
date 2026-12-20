import cn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { useEffect, useMemo, useRef } from "react"

import { formatNumber } from "#src/util/format"
import { selectNothingUntilRelease } from "#src/util/pointer/selectNothing"

import { Tape } from "../sections/TransformSection/ScrubValue/Ruler"
import { nudged, scrubbed } from "../sections/TransformSection/ScrubValue/scrub"
import { useTransformParam } from "../state/paramsContext"
import {
  focusAtom,
  highlightAtoms,
  hoverAtom,
  jumpsAtom,
  mobileAtom,
  scrubModeAtoms,
  type TransformParam,
} from "../state/state"

import rowStyle from "../sections/TransformSection/TransformRow.module.css"
import style from "./TransformTags.module.css"

const DRAG_THRESHOLD = 3
const TAP_MS = 350
const TAP_PX = 12

const LABELS: Record<TransformParam, string> = {
  a: "y scale",
  k: "y shift",
  b: "x scale",
  h: "x shift",
}

const VERTICAL: Record<TransformParam, boolean> = {
  a: true,
  k: true,
  b: false,
  h: false,
}

type PressState = {
  pointerId: number
  startX: number
  startY: number
  from: number
  dragging: boolean
  cleanup: () => void
}

type TapRecord = {
  time: number
  x: number
  y: number
}

const TransformTag = ({ param }: { param: TransformParam }) => {
  const isScale = param === "a" || param === "b"
  const vertical = VERTICAL[param]
  const [value, setValue, flush, defaultValue] = useTransformParam(param)
  const [mode, setMode] = useAtom(scrubModeAtoms[param])
  const lit = useAtomValue(highlightAtoms[param])
  const setHover = useSetAtom(hoverAtom)
  const setFocus = useSetAtom(focusAtom)
  const setJumps = useSetAtom(jumpsAtom)

  const params = useMemo(() => [param] as const, [param])
  const valueRef = useRef(value)
  const pressRef = useRef<PressState | null>(null)
  const lastTapRef = useRef<TapRecord | null>(null)

  useEffect(() => {
    valueRef.current = value
  }, [value])

  useEffect(
    () => () => {
      setHover(params, false)
      setFocus(params, false)
      if (pressRef.current !== null) {
        pressRef.current.cleanup()
        pressRef.current = null
        setMode(null)
      }
    },
    [params, setFocus, setHover, setMode],
  )

  const resetToDefault = () => {
    const from = valueRef.current
    if (from === defaultValue) {
      return
    }
    setJumps([{ param, from, to: defaultValue }])
    valueRef.current = defaultValue
    setValue(defaultValue, { flush: true })
  }

  const endPress = (clientX: number | null, clientY: number | null, isUp: boolean) => {
    const press = pressRef.current
    if (press === null) {
      return
    }
    pressRef.current = null
    press.cleanup()

    if (press.dragging) {
      if (clientX !== null && clientY !== null) {
        const along = vertical ? press.startY - clientY : clientX - press.startX
        const next = scrubbed(press.from, along, isScale, "coarse")
        if (next !== valueRef.current) {
          valueRef.current = next
          setValue(next, { flush: true })
        } else {
          flush()
        }
      } else {
        flush()
      }
      setMode(null)
      lastTapRef.current = null
      return
    }

    if (isUp && clientX !== null && clientY !== null) {
      const now = Date.now()
      const prev = lastTapRef.current
      if (
        prev !== null &&
        now - prev.time <= TAP_MS &&
        Math.hypot(clientX - prev.x, clientY - prev.y) <= TAP_PX
      ) {
        lastTapRef.current = null
        resetToDefault()
      } else {
        lastTapRef.current = { time: now, x: clientX, y: clientY }
      }
    }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) {
      return
    }
    selectNothingUntilRelease(e)
    if (typeof e.currentTarget.setPointerCapture === "function") {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        void 0
      }
    }

    const onWindowUp = (pe: PointerEvent) => {
      if (pressRef.current !== null && pe.pointerId === pressRef.current.pointerId) {
        endPress(pe.clientX, pe.clientY, pe.type === "pointerup")
      }
    }

    const onWindowBlur = () => {
      endPress(null, null, false)
    }

    const cleanup = () => {
      window.removeEventListener("pointerup", onWindowUp)
      window.removeEventListener("pointercancel", onWindowUp)
      window.removeEventListener("blur", onWindowBlur)
    }

    window.addEventListener("pointerup", onWindowUp)
    window.addEventListener("pointercancel", onWindowUp)
    window.addEventListener("blur", onWindowBlur)

    pressRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      from: valueRef.current,
      dragging: false,
      cleanup,
    }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const press = pressRef.current
    if (press === null || e.pointerId !== press.pointerId) {
      return
    }
    const along = vertical ? press.startY - e.clientY : e.clientX - press.startX
    if (!press.dragging) {
      if (Math.abs(along) < DRAG_THRESHOLD) {
        return
      }
      press.dragging = true
      setMode("coarse")
    }
    const next = scrubbed(press.from, along, isScale, "coarse")
    if (next !== valueRef.current) {
      valueRef.current = next
      setValue(next)
    }
  }

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pressRef.current !== null && e.pointerId === pressRef.current.pointerId) {
      endPress(e.clientX, e.clientY, true)
    }
  }

  const onPointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pressRef.current !== null && e.pointerId === pressRef.current.pointerId) {
      endPress(null, null, false)
    }
  }

  const onDoubleClick = () => {
    lastTapRef.current = null
    resetToDefault()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      e.preventDefault()
      const next = nudged(valueRef.current, isScale, 0.1)
      valueRef.current = next
      setValue(next, { flush: true })
    } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      e.preventDefault()
      const next = nudged(valueRef.current, isScale, -0.1)
      valueRef.current = next
      setValue(next, { flush: true })
    }
  }

  const text = formatNumber(value)

  return (
    <div
      className={cn(style.tag, rowStyle.ink)}
      data-param={param}
      data-lit={lit ? "" : undefined}
      data-mode={mode ?? undefined}
      role="slider"
      tabIndex={0}
      aria-label={LABELS[param]}
      aria-valuenow={value}
      aria-valuetext={text}
      onPointerEnter={() => setHover(params, true)}
      onPointerLeave={() => setHover(params, false)}
      onFocus={() => setFocus(params, true)}
      onBlur={() => setFocus(params, false)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
    >
      <span className={style.chip} aria-hidden="true">
        {param}
      </span>
      <span className={style.value} aria-hidden="true">
        {text}
      </span>
      {mode !== null && (
        <Tape className={style.tape} value={value} isScale={isScale} mode={mode} upright={vertical} />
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
        <TransformTag param="k" />
        <TransformTag param="a" />
      </div>
      <div className={style.tags_x}>
        <TransformTag param="h" />
        <TransformTag param="b" />
      </div>
    </>
  )
}
