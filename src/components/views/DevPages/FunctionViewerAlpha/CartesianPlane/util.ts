import type { DragSample, Velocity, ViewState, XExtent } from "./types.ts"

export const MIN_UNIT_SIZE = 0.25
export const MAX_UNIT_SIZE = 100
export const ZOOM_SPEED = 0.0015

export const INERTIA_DECAY = 4.5
export const INERTIA_MIN_SPEED = 24
export const INERTIA_MAX_SPEED = 8000
export const VELOCITY_WINDOW_MS = 120

export const clampZoom = (zoom: number): number => Math.min(MAX_UNIT_SIZE, Math.max(MIN_UNIT_SIZE, zoom))

export const visibleXExtent = (width: number, zoom: number, panX: number): XExtent => ({
  minX: (0 - Math.floor(width / 2)) / zoom - panX,
  maxX: (width - Math.floor(width / 2)) / zoom - panX,
})

export const normalizeWheelDelta = (deltaY: number, deltaMode: number): number =>
  deltaMode === 1 ? deltaY * 16 : deltaY

export type WheelAnchor = {
  zoom: number
  panX: number
  panY: number
  delta: number
  cursorX: number
  cursorY: number
  centerX: number
  centerY: number
}

export const wheelView = ({
  zoom,
  panX,
  panY,
  delta,
  cursorX,
  cursorY,
  centerX,
  centerY,
}: WheelAnchor): ViewState | null => {
  const nextZoom = clampZoom(zoom * Math.exp(-delta * ZOOM_SPEED))
  if (nextZoom === zoom) {
    return null
  }
  const k = 1 / nextZoom - 1 / zoom
  return {
    zoom: nextZoom,
    panX: panX + (cursorX - centerX) * k,
    panY: panY + (centerY - cursorY) * k,
  }
}

export type PinchStep = {
  view: ViewState
  dist: number
  lastDist: number
  midX: number
  midY: number
  lastMidX: number
  lastMidY: number
  rectWidth: number
  rectHeight: number
}

export const pinchView = ({
  view,
  dist,
  lastDist,
  midX,
  midY,
  lastMidX,
  lastMidY,
  rectWidth,
  rectHeight,
}: PinchStep): ViewState => {
  const nextZoom = clampZoom(view.zoom * (dist / lastDist))
  const k = 1 / nextZoom - 1 / view.zoom
  const dx = midX - lastMidX
  const dy = midY - lastMidY
  return {
    zoom: nextZoom,
    panX: view.panX + dx / view.zoom + (midX - rectWidth / 2) * k,
    panY: view.panY - dy / view.zoom + (rectHeight / 2 - midY) * k,
  }
}

export const pruneSamplesToWindow = (samples: DragSample[]): void => {
  while (samples.length > 2) {
    const first = samples[0]
    const last = samples[samples.length - 1]
    if (first === undefined || last === undefined || last.t - first.t <= VELOCITY_WINDOW_MS) {
      break
    }
    samples.shift()
  }
}

export const velocityOfSamples = (samples: DragSample[]): Velocity | null => {
  const last = samples[samples.length - 1]
  if (samples.length < 2 || last === undefined) {
    return null
  }
  const now = last.t
  let firstIndex = samples.findIndex((s) => now - s.t <= VELOCITY_WINDOW_MS)
  if (firstIndex === -1) {
    firstIndex = samples.length - 1
  }
  const first = samples[firstIndex]
  if (first === undefined || last.t <= first.t) {
    return null
  }
  const dt = (last.t - first.t) / 1000
  if (dt <= 0) {
    return null
  }
  const vx = (last.x - first.x) / dt
  const vy = (last.y - first.y) / dt
  if (Math.hypot(vx, vy) < INERTIA_MIN_SPEED) {
    return null
  }
  return { vx, vy }
}

export const clampLaunchSpeed = ({ vx, vy }: Velocity): Velocity => {
  const speed = Math.hypot(vx, vy)
  const scale = Math.min(1, INERTIA_MAX_SPEED / speed)
  return { vx: vx * scale, vy: vy * scale }
}

export const decayVelocity = (vx: number, vy: number, dt: number): Velocity => {
  const decay = Math.exp(-INERTIA_DECAY * dt)
  return { vx: vx * decay, vy: vy * decay }
}
