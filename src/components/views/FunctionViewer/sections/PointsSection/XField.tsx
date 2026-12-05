import {
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from "react"

import { formatNumber, parseNumber } from "#src/util/format"

import { QUANTUM, quantize } from "./format"

import style from "./XField.module.css"

export type XFieldState = {
  editing: boolean
  invalid: boolean
  startValue: number
}

export const XField = ({
  value,
  onChange,
  onCommit,
  onRevert,
  onStateChange,
  onDone,
  inputRef,
}: {
  value: number
  onChange: (next: number) => void
  onCommit: (next: number) => void
  onRevert: (startValue: number) => void
  onStateChange: (state: XFieldState) => void
  onDone: () => void
  inputRef?: RefObject<HTMLInputElement | null> | undefined
}) => {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState("")
  const [invalid, setInvalid] = useState(false)
  const editingRef = useRef(false)
  const startValueRef = useRef(value)
  const justFocusedRef = useRef(false)

  const display = editing ? draft : formatNumber(value)
  const chars = Math.max(1, display.length)

  const stopEditing = () => {
    editingRef.current = false
    justFocusedRef.current = false
    setEditing(false)
    setInvalid(false)
    onStateChange({ editing: false, invalid: false, startValue: startValueRef.current })
  }

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    if (editingRef.current) {
      return
    }
    editingRef.current = true
    startValueRef.current = value
    justFocusedRef.current = true
    setEditing(true)
    setDraft(formatNumber(value))
    setInvalid(false)
    onStateChange({ editing: true, invalid: false, startValue: value })
    e.currentTarget.select()
  }

  const handleMouseUp = (e: MouseEvent<HTMLInputElement>) => {
    if (justFocusedRef.current) {
      justFocusedRef.current = false
      e.preventDefault()
      e.currentTarget.select()
    }
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    justFocusedRef.current = false
    setDraft(e.target.value)
    if (invalid) {
      setInvalid(false)
      onStateChange({ editing: true, invalid: false, startValue: startValueRef.current })
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    justFocusedRef.current = false
    if (e.key === "Enter") {
      e.preventDefault()
      const parsed = parseNumber(draft)
      if (parsed === null) {
        setInvalid(true)
        onStateChange({ editing: true, invalid: true, startValue: startValueRef.current })
        return
      }
      stopEditing()
      onCommit(parsed)
      onDone()
      return
    }
    if (e.key === "Escape") {
      e.preventDefault()
      const start = startValueRef.current
      stopEditing()
      onRevert(start)
      onDone()
      return
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault()
      const step = e.key === "ArrowUp" ? QUANTUM : -QUANTUM
      const base = parseNumber(draft) ?? value
      const next = quantize(base + step)
      setDraft(formatNumber(next))
      if (invalid) {
        setInvalid(false)
        onStateChange({ editing: true, invalid: false, startValue: startValueRef.current })
      }
      onChange(next)
    }
  }

  const handleBlur = () => {
    if (!editingRef.current) {
      return
    }
    const parsed = parseNumber(draft)
    const start = startValueRef.current
    stopEditing()
    if (parsed === null) {
      onRevert(start)
    } else {
      onCommit(parsed)
    }
  }

  return (
    <input
      ref={inputRef}
      inputMode="decimal"
      enterKeyHint="done"
      autoComplete="off"
      spellCheck={false}
      tabIndex={-1}
      aria-label="x of P, value"
      readOnly={!editing}
      className={style.field}
      type="text"
      value={display}
      style={{ "--chars": chars } as CSSProperties}
      data-editing={editing ? "" : undefined}
      aria-invalid={invalid || undefined}
      onFocus={handleFocus}
      onMouseUp={handleMouseUp}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    />
  )
}
