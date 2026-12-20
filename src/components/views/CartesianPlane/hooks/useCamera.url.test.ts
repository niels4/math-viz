import { useCallback, useRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { queryParamAtom, useQueryParam } from "#src/components/router/queryParamAtom"
import { act, renderHook, updateLocationHash } from "#test"

import { defaultCenter, defaultScale, maxScale, minScale } from "../constants"
import { useCamera } from "./useCamera"

const centerParam = queryParamAtom<[number, number]>("center", {
  parse: (raw) => {
    if (raw == null) {
      return undefined
    }
    const parts = raw.split(",")
    if (parts.length !== 2) {
      return undefined
    }
    const x = Number(parts[0])
    const y = Number(parts[1])
    return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : undefined
  },
  serialize: ([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`,
  defaultValue: defaultCenter,
  debounceMs: 200,
})

const scaleParam = queryParamAtom<number>("scale", {
  parse: (raw) => {
    if (raw == null) {
      return undefined
    }
    const n = Number(raw)
    return Number.isFinite(n) && n >= minScale && n <= maxScale ? n : undefined
  },
  serialize: (v) => String(Number(v.toPrecision(3))),
  defaultValue: defaultScale,
  debounceMs: 200,
})

const makeCanvas = (width = 400, height = 300): HTMLCanvasElement => {
  const canvas = document.createElement("canvas")
  Object.defineProperty(canvas, "clientLeft", { value: 0, configurable: true })
  Object.defineProperty(canvas, "clientTop", { value: 0, configurable: true })
  canvas.getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      right: width,
      bottom: height,
      width,
      height,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect
  return canvas
}

const makePointerEvent = (
  type: string,
  init: { clientX: number; clientY: number; timeStamp: number },
): PointerEvent => {
  const Ctor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent
  const event = new Ctor(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX,
    clientY: init.clientY,
    button: 0,
  }) as PointerEvent
  Object.defineProperty(event, "pointerId", { value: 1, configurable: true })
  Object.defineProperty(event, "pointerType", { value: "mouse", configurable: true })
  Object.defineProperty(event, "timeStamp", { value: init.timeStamp, configurable: true })
  return event
}

const installFakeRaf = () => {
  let nextId = 1
  let now = 0
  const queue = new Map<number, FrameRequestCallback>()

  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    const id = nextId++
    queue.set(id, cb)
    return id
  })
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
    queue.delete(id)
  })

  const step = async (dt = 1000 / 60): Promise<boolean> => {
    if (queue.size === 0) {
      return false
    }
    now += dt
    const entries = [...queue.entries()]
    queue.clear()
    await act(async () => {
      for (const [, cb] of entries) {
        cb(now)
      }
    })
    return true
  }

  const flush = async (maxFrames = 200, dt = 1000 / 60): Promise<number> => {
    let count = 0
    while (count < maxFrames && (await step(dt))) {
      count++
    }
    return count
  }

  return { step, flush }
}

beforeEach(async () => {
  await updateLocationHash("#function-viewer")
})

afterEach(async () => {
  vi.restoreAllMocks()
  await updateLocationHash("#function-viewer")
})

describe("useCamera URL integration", () => {
  it("flushes center and scale together once at the end of a wheel zoom", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300)

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter, flushCenter] = useQueryParam(centerParam)
      const [scale, setScale, flushScale] = useQueryParam(scaleParam)
      const onSettle = useCallback(() => {
        flushCenter()
        flushScale()
      }, [flushCenter, flushScale])
      useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center, scale }
    })

    await act(async () => {
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, clientX: 300, clientY: 100 }))
    })
    await raf.step()
    expect(window.location.hash).toBe("#function-viewer")

    await raf.flush()
    expect(result.current.scale).toBeCloseTo(0.5 * Math.exp(0.1), 5)
    expect(window.location.hash).toContain("scale=0.553")
    expect(window.location.hash).toContain("center=-0.2103,-0.1052")
  })

  it("adopts browser Back/Forward URL changes when idle before the next gesture", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300)

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter, flushCenter] = useQueryParam(centerParam)
      const [scale, setScale, flushScale] = useQueryParam(scaleParam)
      const onSettle = useCallback(() => {
        flushCenter()
        flushScale()
      }, [flushCenter, flushScale])
      useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center, scale }
    })

    await act(async () => {
      await updateLocationHash("#function-viewer?center=2.0000,-1.0000&scale=1")
    })
    await expect.poll(() => result.current.center).toEqual([2, -1])
    await expect.poll(() => result.current.scale).toBe(1)

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerdown", { clientX: 100, clientY: 100, timeStamp: 0 }))
      canvas.dispatchEvent(makePointerEvent("pointermove", { clientX: 125, clientY: 100, timeStamp: 16 }))
      canvas.dispatchEvent(makePointerEvent("pointerup", { clientX: 125, clientY: 100, timeStamp: 400 }))
    })
    await raf.flush()

    expect(result.current.center[0]).toBeCloseTo(1, 5)
    expect(result.current.center[1]).toBeCloseTo(-1, 5)
    expect(window.location.hash).toContain("center=1.0000,-1.0000")
  })

  it("animates back to origin and removes center and scale from the URL hash once settled", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300)

    await updateLocationHash("#function-viewer?center=2.0000,-1.0000&scale=2")

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter, flushCenter] = useQueryParam(centerParam)
      const [scale, setScale, flushScale] = useQueryParam(scaleParam)
      const onSettle = useCallback(() => {
        flushCenter()
        flushScale()
      }, [flushCenter, flushScale])
      const { animateTo } = useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center, scale, animateTo }
    })

    await expect.poll(() => result.current.center).toEqual([2, -1])
    await expect.poll(() => result.current.scale).toBe(2)

    await act(async () => {
      result.current.animateTo(defaultCenter, defaultScale)
    })
    for (let i = 0; i < 6; i++) {
      await raf.step()
    }
    expect(result.current.center[0]).toBeGreaterThan(0)
    expect(result.current.center[0]).toBeLessThan(2)
    expect(result.current.scale).toBeGreaterThan(0.5)
    expect(result.current.scale).toBeLessThan(2)

    await raf.flush()
    expect(result.current.center).toEqual(defaultCenter)
    expect(result.current.scale).toBe(defaultScale)
    expect(window.location.hash).toBe("#function-viewer")
  })
})
