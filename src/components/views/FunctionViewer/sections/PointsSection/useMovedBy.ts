import { useAtomValue } from "jotai"
import { useEffect, useRef, useState } from "react"

import { transformDragAtom } from "../../state/state"

const LINGER_MS = 600
const MOVE_EPS = 1e-9

export const useMovedBy = (x: number, y: number): number | null => {
  const dragging = useAtomValue(transformDragAtom)
  const [delta, setDelta] = useState<number | null>(null)

  const prevDragRef = useRef(false)
  const startYRef = useRef(y)
  const movedRef = useRef(false)
  const prevXRef = useRef(x)
  const prevYRef = useRef(y)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }

    const xChanged = x !== prevXRef.current
    const yChanged = y !== prevYRef.current
    const wasDragging = prevDragRef.current

    if (xChanged) {
      clearTimer()
      startYRef.current = y
      movedRef.current = false
      setDelta(null)
    } else if (dragging) {
      if (!wasDragging) {
        clearTimer()
        startYRef.current = prevYRef.current
        movedRef.current = false
        setDelta(null)
      }
      const diff = y - startYRef.current
      if (Number.isFinite(diff) && Math.abs(diff) > MOVE_EPS) {
        movedRef.current = true
      }
      if (movedRef.current) {
        setDelta(diff)
      }
    } else if (wasDragging) {
      clearTimer()
      if (movedRef.current) {
        const diff = y - startYRef.current
        setDelta(diff)
        timerRef.current = setTimeout(() => {
          timerRef.current = null
          movedRef.current = false
          setDelta(null)
        }, LINGER_MS)
      } else {
        setDelta(null)
      }
    } else if (yChanged) {
      clearTimer()
      movedRef.current = false
      setDelta(null)
    }

    prevDragRef.current = dragging
    prevXRef.current = x
    prevYRef.current = y
  }, [x, y, dragging])

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
      }
    },
    [],
  )

  return delta
}
