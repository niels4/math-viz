import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"

import { fromPx, hitTest, type PlotHandle, type PlotMarker, type PlotPoint } from "../draw/drawCartesianPlane"
import type { GridLayout } from "../draw/grid"

const capturePointer = (canvas: HTMLCanvasElement, pointerId: number): void => {
  try {
    canvas.setPointerCapture?.(pointerId)
  } catch {}
}

const eventPoint = (canvas: HTMLCanvasElement, e: PointerEvent, grid: GridLayout): PlotPoint => {
  if (e.target === canvas) {
    return fromPx(grid, [e.offsetX, e.offsetY])
  }
  const rect = canvas.getBoundingClientRect()
  return fromPx(grid, [e.clientX - rect.left - canvas.clientLeft, e.clientY - rect.top - canvas.clientTop])
}

export const useMouseHandles = (
  grid: GridLayout,
  items: readonly (PlotHandle | PlotMarker)[],
  onHoverPlane?: (point: PlotPoint | null) => void,
): {
  hovering: boolean
  dragging: boolean
  onPointerMove: (e: ReactPointerEvent<HTMLCanvasElement>) => void
  onPointerDown: (e: ReactPointerEvent<HTMLCanvasElement>) => void
  onPointerLeave: () => void
} => {
  const [hovering, setHovering] = useState(false)
  const [dragging, setDragging] = useState(false)
  const hoveringIndexRef = useRef(-1)
  const draggingRef = useRef(false)
  const cleanupDragRef = useRef<(() => void) | null>(null)
  const latestRef = useRef({ grid, items, onHoverPlane })

  useLayoutEffect(() => {
    latestRef.current = { grid, items, onHoverPlane }
  }, [grid, items, onHoverPlane])

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.()
    }
  }, [])

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current) {
      return
    }
    const { grid: currentGrid, items: currentItems, onHoverPlane: hoverPlane } = latestRef.current
    const px: [number, number] = [e.nativeEvent.offsetX, e.nativeEvent.offsetY]
    const hit = hitTest(currentGrid, currentItems, px, e.pointerType)
    const point = fromPx(currentGrid, px)
    const prev = hoveringIndexRef.current
    if (hit !== prev) {
      if (prev !== -1) {
        currentItems[prev]?.handlers?.onHoverEnd?.(e.nativeEvent, point)
      }
      hoveringIndexRef.current = hit
    }
    if (hit !== -1) {
      setHovering(true)
      currentItems[hit]?.handlers?.onHover?.(e.nativeEvent, point)
      hoverPlane?.(null)
    } else {
      setHovering(false)
      hoverPlane?.(point)
    }
  }, [])

  const onPointerLeave = useCallback(() => {
    latestRef.current.onHoverPlane?.(null)
  }, [])

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLCanvasElement>) => {
    const { grid: currentGrid, items: currentItems, onHoverPlane: hoverPlane } = latestRef.current
    const px: [number, number] = [e.nativeEvent.offsetX, e.nativeEvent.offsetY]
    const hit = hitTest(currentGrid, currentItems, px, e.pointerType)
    if (hit === -1) {
      return
    }
    const item = currentItems[hit]
    if (!item?.handlers) {
      return
    }
    const point = fromPx(currentGrid, px)
    item.handlers.onPointerDown?.(e.nativeEvent, point)
    if (!item.handlers.onDrag) {
      return
    }

    const canvas = e.currentTarget
    const fallbackHandlers = item.handlers
    capturePointer(canvas, e.pointerId)
    hoverPlane?.(null)
    draggingRef.current = true
    setDragging(true)

    const onMove = (ev: PointerEvent) => {
      const { grid: latestGrid, items: latestItems } = latestRef.current
      const pt = eventPoint(canvas, ev, latestGrid)
      const handler = latestItems[hit]?.handlers?.onDrag ?? fallbackHandlers.onDrag
      handler?.(ev, pt)
    }

    const stopDrag = () => {
      canvas.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      cleanupDragRef.current = null
      draggingRef.current = false
      setDragging(false)
    }

    const onUp = (ev: PointerEvent) => {
      stopDrag()
      const { grid: latestGrid, items: latestItems } = latestRef.current
      const pt = eventPoint(canvas, ev, latestGrid)
      const handler = latestItems[hit]?.handlers?.onPointerUp ?? fallbackHandlers.onPointerUp
      handler?.(ev, pt)
    }

    cleanupDragRef.current?.()
    cleanupDragRef.current = stopDrag
    canvas.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
  }, [])

  return { hovering, dragging, onPointerMove, onPointerDown, onPointerLeave }
}
