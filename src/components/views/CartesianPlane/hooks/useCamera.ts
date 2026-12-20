import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"

import { SPRING_DURATION_MS, springAt } from "#src/util/spring"

import { maxScale, minScale, unscaledUnitSize } from "../constants"
import { canAnimate } from "./usePlotCurves"

const scaleSpeed = 0.001
const zoomRate = 0.012
const scaleEpsilon = 0.001
const minFlickSpeed = 0.15
const friction = 0.0045
const stopSpeed = 0.02
const flickWindow = 80
const maxFrameDt = 50
const firstFrameDt = 1000 / 60

type Point = [number, number]
type CameraState = { center: Point; scale: number }
type Sample = { time: number; at: Point }
type ResetAnimation = {
  fromCenter: Point
  toCenter: Point
  fromScale: number
  toScale: number
  elapsed: number
}

const clampScale = (s: number): number => Math.min(maxScale, Math.max(minScale, s))

const trimSamples = (samples: Sample[], now: number): void => {
  while (samples.length > 1) {
    const second = samples[1]
    if (!second || now - second.time < flickWindow) {
      break
    }
    samples.shift()
  }
}

const releaseVelocity = (samples: Sample[], now: number): Point | null => {
  trimSamples(samples, now)
  const first = samples[0]
  const last = samples[samples.length - 1]
  if (!first || !last) {
    return null
  }
  const dt = now - first.time
  if (dt <= 0) {
    return null
  }
  return [(last.at[0] - first.at[0]) / dt, (last.at[1] - first.at[1]) / dt]
}

const offsetFromCenter = (canvas: HTMLCanvasElement, clientX: number, clientY: number): Point => {
  const rect = canvas.getBoundingClientRect()
  const innerWidth = rect.width - canvas.clientLeft * 2
  const innerHeight = rect.height - canvas.clientTop * 2
  return [
    clientX - rect.left - canvas.clientLeft - Math.floor(innerWidth / 2),
    clientY - rect.top - canvas.clientTop - Math.floor(innerHeight / 2),
  ]
}

const capturePointer = (canvas: HTMLCanvasElement, pointerId: number): void => {
  try {
    canvas.setPointerCapture?.(pointerId)
  } catch {}
}

export const useCamera = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  center: Point,
  setCenter: (center: Point) => void,
  scale: number,
  setScale: (scale: number) => void,
  onSettle: () => void,
  disabled = false,
): { panning: boolean; animateTo: (center: Point, scale: number) => void } => {
  const [panning, setPanning] = useState(false)
  const latestRef = useRef({ center, scale, setCenter, setScale, onSettle })
  const animateToRef = useRef<((center: Point, scale: number) => void) | null>(null)

  useLayoutEffect(() => {
    latestRef.current = { center, scale, setCenter, setScale, onSettle }
  }, [center, scale, setCenter, setScale, onSettle])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const init = latestRef.current
    let cur: CameraState = { center: [init.center[0], init.center[1]], scale: init.scale }
    let published: CameraState = { center: [init.center[0], init.center[1]], scale: init.scale }
    let targetScale = cur.scale
    let anchor: Point = [0, 0]
    let glide: Point | null = null
    let resetAnim: ResetAnimation | null = null
    const pointers = new Map<number, Point>()
    let samples: Sample[] = []
    let frame = 0
    let lastFrameTime: number | null = null

    const zooming = (): boolean => targetScale !== cur.scale
    const idle = (): boolean => pointers.size === 0 && glide === null && !zooming() && resetAnim === null

    const panBy = (dx: number, dy: number): void => {
      cur = {
        ...cur,
        center: [
          cur.center[0] - (dx * cur.scale) / unscaledUnitSize,
          cur.center[1] + (dy * cur.scale) / unscaledUnitSize,
        ],
      }
    }

    const pinch = (a0: Point, b0: Point, a1: Point, b1: Point): void => {
      const spreadBefore = Math.hypot(b0[0] - a0[0], b0[1] - a0[1])
      const spreadAfter = Math.hypot(b1[0] - a1[0], b1[1] - a1[1])
      if (spreadBefore === 0 || spreadAfter === 0) {
        return
      }
      const [x0, y0] = offsetFromCenter(canvas, (a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2)
      const [x1, y1] = offsetFromCenter(canvas, (a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2)
      const oldScale = cur.scale
      const newScale = clampScale((oldScale * spreadBefore) / spreadAfter)
      cur = {
        center: [
          cur.center[0] + (x0 * oldScale - x1 * newScale) / unscaledUnitSize,
          cur.center[1] - (y0 * oldScale - y1 * newScale) / unscaledUnitSize,
        ],
        scale: newScale,
      }
      targetScale = newScale
    }

    const adoptIfIdle = (): void => {
      if (!idle()) {
        return
      }
      const { center: propCenter, scale: propScale } = latestRef.current
      cur = { center: [propCenter[0], propCenter[1]], scale: propScale }
      published = { center: [propCenter[0], propCenter[1]], scale: propScale }
      targetScale = propScale
    }

    const publish = (): void => {
      const { setCenter: writeCenter, setScale: writeScale } = latestRef.current
      if (cur.center[0] !== published.center[0] || cur.center[1] !== published.center[1]) {
        const nextCenter: Point = [cur.center[0], cur.center[1]]
        published = { ...published, center: nextCenter }
        writeCenter(nextCenter)
      }
      if (cur.scale !== published.scale) {
        published = { ...published, scale: cur.scale }
        writeScale(cur.scale)
      }
    }

    const step = (now: number): void => {
      frame = 0
      const dt =
        lastFrameTime === null ? firstFrameDt : Math.min(Math.max(0, now - lastFrameTime), maxFrameDt)
      lastFrameTime = now

      if (resetAnim !== null) {
        const elapsed = resetAnim.elapsed + dt
        if (elapsed >= SPRING_DURATION_MS) {
          cur = {
            center: [resetAnim.toCenter[0], resetAnim.toCenter[1]],
            scale: resetAnim.toScale,
          }
          targetScale = resetAnim.toScale
          resetAnim = null
        } else {
          resetAnim = { ...resetAnim, elapsed }
          const p = springAt(elapsed)
          const { fromCenter, toCenter, fromScale, toScale } = resetAnim
          const nextScale = fromScale === toScale ? toScale : fromScale * (toScale / fromScale) ** p
          const w = fromScale === toScale ? p : (nextScale - fromScale) / (toScale - fromScale)
          cur = {
            center: [
              fromCenter[0] + (toCenter[0] - fromCenter[0]) * w,
              fromCenter[1] + (toCenter[1] - fromCenter[1]) * w,
            ],
            scale: nextScale,
          }
          targetScale = nextScale
        }
      } else {
        if (zooming()) {
          const prevScale = cur.scale
          let nextScale = prevScale + (targetScale - prevScale) * (1 - Math.exp(-zoomRate * dt))
          if (Math.abs(targetScale - nextScale) < scaleEpsilon * targetScale) {
            nextScale = targetScale
          }
          const d = (prevScale - nextScale) / unscaledUnitSize
          cur = {
            center: [cur.center[0] + anchor[0] * d, cur.center[1] - anchor[1] * d],
            scale: nextScale,
          }
        }

        if (glide !== null) {
          const decay = Math.exp(-friction * dt)
          const vx = glide[0] * decay
          const vy = glide[1] * decay
          if (Math.hypot(vx, vy) < stopSpeed) {
            glide = null
          } else {
            glide = [vx, vy]
            panBy(vx * dt, vy * dt)
          }
        }
      }

      publish()

      if (idle()) {
        lastFrameTime = null
        latestRef.current.onSettle()
      } else if (glide !== null || zooming() || resetAnim !== null) {
        frame = requestAnimationFrame(step)
      } else {
        lastFrameTime = null
      }
    }

    const ensureLoop = (): void => {
      if (frame === 0) {
        frame = requestAnimationFrame(step)
      }
    }

    const onWheel = (e: WheelEvent): void => {
      adoptIfIdle()
      if (resetAnim !== null) {
        resetAnim = null
        targetScale = cur.scale
      }
      anchor = offsetFromCenter(canvas, e.clientX, e.clientY)
      targetScale = clampScale(targetScale * Math.exp(e.deltaY * scaleSpeed))
      if (zooming()) {
        ensureLoop()
      }
    }

    const onPointerDown = (e: PointerEvent): void => {
      if (disabled) {
        return
      }
      if (e.pointerType === "mouse" && e.button !== 0) {
        return
      }
      adoptIfIdle()
      glide = null
      if (resetAnim !== null) {
        resetAnim = null
        targetScale = cur.scale
      }
      capturePointer(canvas, e.pointerId)
      const pos: Point = [e.clientX, e.clientY]
      pointers.set(e.pointerId, pos)
      if (pointers.size === 1) {
        samples = [{ time: e.timeStamp, at: pos }]
        setPanning(true)
      } else {
        samples = []
      }
    }

    const onPointerMove = (e: PointerEvent): void => {
      if (disabled) {
        return
      }
      const prev = pointers.get(e.pointerId)
      if (!prev) {
        return
      }
      const next: Point = [e.clientX, e.clientY]
      if (pointers.size === 1) {
        pointers.set(e.pointerId, next)
        panBy(next[0] - prev[0], next[1] - prev[1])
        samples.push({ time: e.timeStamp, at: next })
        trimSamples(samples, e.timeStamp)
        ensureLoop()
        return
      }
      const ids = [...pointers.keys()]
      const firstId = ids[0]
      const secondId = ids[1]
      if (firstId === undefined || secondId === undefined) {
        return
      }
      const a0 = pointers.get(firstId)
      const b0 = pointers.get(secondId)
      pointers.set(e.pointerId, next)
      if (!a0 || !b0 || (e.pointerId !== firstId && e.pointerId !== secondId)) {
        return
      }
      const a1 = pointers.get(firstId)
      const b1 = pointers.get(secondId)
      if (!a1 || !b1) {
        return
      }
      pinch(a0, b0, a1, b1)
      ensureLoop()
    }

    const onPointerUp = (e: PointerEvent): void => {
      const had = pointers.delete(e.pointerId)
      if (!had) {
        setPanning(false)
        return
      }
      if (pointers.size > 0) {
        samples = []
        return
      }
      setPanning(false)
      const vel = releaseVelocity(samples, e.timeStamp)
      samples = []
      if (vel !== null && Math.hypot(vel[0], vel[1]) >= minFlickSpeed) {
        glide = vel
      }
      ensureLoop()
    }

    animateToRef.current = (nextCenter: Point, nextScale: number) => {
      const clampedScale = clampScale(nextScale)
      adoptIfIdle()
      if (
        resetAnim !== null &&
        resetAnim.toCenter[0] === nextCenter[0] &&
        resetAnim.toCenter[1] === nextCenter[1] &&
        resetAnim.toScale === clampedScale
      ) {
        return
      }
      glide = null
      resetAnim = null
      targetScale = cur.scale
      if (cur.center[0] === nextCenter[0] && cur.center[1] === nextCenter[1] && cur.scale === clampedScale) {
        return
      }
      if (!canAnimate()) {
        cur = { center: [nextCenter[0], nextCenter[1]], scale: clampedScale }
        targetScale = clampedScale
        publish()
        latestRef.current.onSettle()
        return
      }
      resetAnim = {
        fromCenter: [cur.center[0], cur.center[1]],
        toCenter: [nextCenter[0], nextCenter[1]],
        fromScale: cur.scale,
        toScale: clampedScale,
        elapsed: 0,
      }
      ensureLoop()
    }

    canvas.addEventListener("wheel", onWheel)
    canvas.addEventListener("pointerdown", onPointerDown)
    canvas.addEventListener("pointermove", onPointerMove)
    canvas.addEventListener("pointerup", onPointerUp)
    canvas.addEventListener("pointercancel", onPointerUp)

    return () => {
      animateToRef.current = null
      if (frame !== 0) {
        cancelAnimationFrame(frame)
      }
      canvas.removeEventListener("wheel", onWheel)
      canvas.removeEventListener("pointerdown", onPointerDown)
      canvas.removeEventListener("pointermove", onPointerMove)
      canvas.removeEventListener("pointerup", onPointerUp)
      canvas.removeEventListener("pointercancel", onPointerUp)
      setPanning(false)
    }
  }, [canvasRef, disabled])

  const animateTo = useCallback((nextCenter: Point, nextScale: number) => {
    if (animateToRef.current !== null) {
      animateToRef.current(nextCenter, nextScale)
      return
    }
    const clampedScale = clampScale(nextScale)
    latestRef.current.setCenter([nextCenter[0], nextCenter[1]])
    latestRef.current.setScale(clampedScale)
    latestRef.current.onSettle()
  }, [])

  return { panning, animateTo }
}
