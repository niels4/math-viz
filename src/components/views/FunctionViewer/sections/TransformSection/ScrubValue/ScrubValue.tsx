import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { createPortal } from "react-dom"

import { ArrowKey, Key, Tip } from "#src/components/ui/Tip.tsx"
import { formatNumber, parseNumber } from "#src/util/format.ts"
import { selectNothingUntilRelease } from "#src/util/pointer/selectNothing.ts"

import { useTransformParam } from "../../../state/paramsContext.ts"
import {
  highlightAtoms,
  jumpsAtom,
  scrubModeAtoms,
  type ScrubMode,
  type TransformParam,
} from "../../../state/state.ts"
import { Ruler } from "./Ruler.tsx"
import { nudged, scrubbed, scrubMode, wheelDx } from "./scrub.ts"

import style from "./ScrubValue.module.css"

const DRAG_THRESHOLD = 3
const REST_MS = 400

type PressState = {
  pointerId: number
  startX: number
  lastX: number
  from: number
  dragging: boolean
  mode: ScrubMode
  cleanup: () => void
}

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg className={style.chevron} width="6" height="12" viewBox="0 0 6 12" aria-hidden="true">
    <path d={dir === "left" ? "M5 2L1 6L5 10" : "M1 2L5 6L1 10"} />
  </svg>
)

const HoverTip = ({ anchorStyle, defaultValue }: { anchorStyle: CSSProperties; defaultValue: number }) => (
  <Tip className={style.tip} style={anchorStyle}>
    {["Drag", "sideways", "·", "double-click:", "back", "to", String(defaultValue)].map((word, i) => (
      <span key={i}>{word}</span>
    ))}
  </Tip>
)

const TypingTip = ({ anchorStyle }: { anchorStyle: CSSProperties }) => (
  <Tip className={style.tip} style={anchorStyle}>
    <Key>Enter</Key>
    <span>apply ·</span>
    <Key>Esc</Key>
    <span>cancel ·</span>
    <ArrowKey dir="up" />
    <ArrowKey dir="down" />
    <span>nudge 0.1</span>
  </Tip>
)

export const ScrubValue = ({ id, param }: { id: string; param: TransformParam }) => {
  const isScale = param === "a" || param === "b"
  const [value, setValue, flush, defaultValue] = useTransformParam(param)
  const [mode, setMode] = useAtom(scrubModeAtoms[param])
  const lit = useAtomValue(highlightAtoms[param])
  const setJumps = useSetAtom(jumpsAtom)

  const [draft, setDraft] = useState<string | null>(null)
  const [typing, setTyping] = useState(false)
  const [hovered, setHovered] = useState(false)

  const boxRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const valueRef = useRef(value)
  const typingFromRef = useRef<number | null>(null)
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pressRef = useRef<PressState | null>(null)

  useEffect(() => {
    valueRef.current = value
  }, [value])

  const clearHover = () => {
    if (hoverTimerRef.current !== null) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
    setHovered(false)
  }

  useEffect(
    () => () => {
      if (hoverTimerRef.current !== null) {
        clearTimeout(hoverTimerRef.current)
      }
      if (pressRef.current !== null) {
        pressRef.current.cleanup()
        pressRef.current = null
        setMode(null)
      }
    },
    [setMode],
  )

  useEffect(() => {
    const el = boxRef.current
    if (el === null) {
      return
    }
    const onWheel = (e: WheelEvent) => {
      if (document.activeElement === inputRef.current) {
        return
      }
      e.preventDefault()
      const next = scrubbed(valueRef.current, wheelDx(e), isScale, scrubMode(e))
      if (next !== valueRef.current) {
        valueRef.current = next
        setValue(next)
      }
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => {
      el.removeEventListener("wheel", onWheel)
    }
  }, [isScale, setValue])

  const commit = () => {
    if (draft === null) {
      return
    }
    const parsed = parseNumber(draft)
    setDraft(null)
    if (parsed !== null && !(isScale && parsed === 0)) {
      valueRef.current = parsed
      setValue(parsed, { flush: true })
    }
  }

  const endPress = (clientX: number | null, focusOnClick: boolean) => {
    const press = pressRef.current
    if (press === null) {
      return
    }
    pressRef.current = null
    press.cleanup()

    if (press.dragging) {
      if (clientX !== null) {
        const next = scrubbed(press.from, clientX - press.startX, isScale, press.mode)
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
    } else if (focusOnClick) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || document.activeElement === inputRef.current) {
      return
    }
    clearHover()
    selectNothingUntilRelease(e)
    if (typeof e.currentTarget.setPointerCapture === "function") {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        void 0
      }
    }

    const onKeyChange = (ke: KeyboardEvent) => {
      const press = pressRef.current
      if (press === null || !press.dragging) {
        return
      }
      const nextMode = scrubMode(ke)
      if (nextMode === press.mode) {
        return
      }
      press.startX = press.lastX
      press.from = valueRef.current
      press.mode = nextMode
      setMode(nextMode)
      const next = scrubbed(press.from, 0, isScale, nextMode)
      if (next !== valueRef.current) {
        valueRef.current = next
        setValue(next)
      }
    }

    const onWindowUp = (pe: PointerEvent) => {
      if (pressRef.current !== null && pe.pointerId === pressRef.current.pointerId) {
        endPress(pe.clientX, pe.type === "pointerup")
      }
    }

    const onWindowBlur = () => {
      endPress(null, false)
    }

    const cleanup = () => {
      window.removeEventListener("keydown", onKeyChange)
      window.removeEventListener("keyup", onKeyChange)
      window.removeEventListener("pointerup", onWindowUp)
      window.removeEventListener("pointercancel", onWindowUp)
      window.removeEventListener("blur", onWindowBlur)
    }

    window.addEventListener("keydown", onKeyChange)
    window.addEventListener("keyup", onKeyChange)
    window.addEventListener("pointerup", onWindowUp)
    window.addEventListener("pointercancel", onWindowUp)
    window.addEventListener("blur", onWindowBlur)

    pressRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      from: valueRef.current,
      dragging: false,
      mode: scrubMode(e),
      cleanup,
    }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const press = pressRef.current
    if (press === null || e.pointerId !== press.pointerId) {
      return
    }
    press.lastX = e.clientX
    const dx = e.clientX - press.startX
    if (!press.dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) {
        return
      }
      press.dragging = true
      press.mode = scrubMode(e)
      setMode(press.mode)
    } else {
      const nextMode = scrubMode(e)
      if (nextMode !== press.mode) {
        press.startX = e.clientX
        press.from = valueRef.current
        press.mode = nextMode
        setMode(nextMode)
      }
    }
    const next = scrubbed(press.from, e.clientX - press.startX, isScale, press.mode)
    if (next !== valueRef.current) {
      valueRef.current = next
      setValue(next)
    }
  }

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pressRef.current !== null && e.pointerId === pressRef.current.pointerId) {
      endPress(e.clientX, true)
    }
  }

  const onPointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pressRef.current !== null && e.pointerId === pressRef.current.pointerId) {
      endPress(null, false)
    }
  }

  const onPointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || pressRef.current !== null || typing) {
      return
    }
    clearHover()
    hoverTimerRef.current = setTimeout(() => {
      hoverTimerRef.current = null
      setHovered(true)
    }, REST_MS)
  }

  const onDoubleClick = () => {
    clearHover()
    const from = valueRef.current
    setDraft(null)
    inputRef.current?.blur()
    if (from !== defaultValue) {
      setJumps([{ param, from, to: defaultValue }])
    }
    valueRef.current = defaultValue
    setValue(defaultValue, { flush: true })
  }

  const anchorStyle = { positionAnchor: `--${id}` } as CSSProperties

  return (
    <>
      <div
        ref={boxRef}
        className={style.box}
        data-lit={lit ? "" : undefined}
        data-mode={mode ?? undefined}
        onPointerEnter={onPointerEnter}
        onPointerLeave={clearHover}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onDoubleClick={onDoubleClick}
      >
        <Chevron dir="left" />
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="decimal"
          className={style.field}
          value={draft ?? formatNumber(value)}
          onFocus={(e) => {
            clearHover()
            setTyping(true)
            typingFromRef.current = valueRef.current
            e.currentTarget.select()
          }}
          onBlur={() => {
            commit()
            typingFromRef.current = null
            setTyping(false)
          }}
          onChange={(e) => setDraft(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              commit()
            } else if (e.key === "Escape") {
              e.preventDefault()
              const restore = typingFromRef.current
              const from = valueRef.current
              e.currentTarget.blur()
              if (restore !== null) {
                if (from !== restore) {
                  setJumps([{ param, from, to: restore }])
                }
                valueRef.current = restore
                setValue(restore, { flush: true })
              }
            } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault()
              const step = e.shiftKey ? 0.01 : 0.1
              const delta = e.key === "ArrowUp" ? step : -step
              const parsedDraft = draft !== null ? parseNumber(draft) : null
              const base =
                parsedDraft !== null && !(isScale && parsedDraft === 0) ? parsedDraft : valueRef.current
              const next = nudged(base, isScale, delta)
              setDraft(null)
              valueRef.current = next
              setValue(next)
            }
          }}
        />
        <Chevron dir="right" />
      </div>
      {mode !== null && <Ruler value={value} isScale={isScale} mode={mode} />}
      {typing
        ? createPortal(<TypingTip anchorStyle={anchorStyle} />, document.body)
        : hovered && mode === null
          ? createPortal(<HoverTip anchorStyle={anchorStyle} defaultValue={defaultValue} />, document.body)
          : null}
    </>
  )
}
