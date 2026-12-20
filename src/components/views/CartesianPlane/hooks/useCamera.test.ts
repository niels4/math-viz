import { useRef, useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { act, renderHook } from "#test"

import { useCamera } from "./useCamera"

const makeCanvas = (width = 400, height = 300, border = 1): HTMLCanvasElement => {
  const canvas = document.createElement("canvas")
  Object.defineProperty(canvas, "clientLeft", { value: border, configurable: true })
  Object.defineProperty(canvas, "clientTop", { value: border, configurable: true })
  canvas.getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      right: width + border * 2,
      bottom: height + border * 2,
      width: width + border * 2,
      height: height + border * 2,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect
  return canvas
}

const makePointerEvent = (
  type: string,
  init: {
    clientX?: number
    clientY?: number
    pointerId?: number
    pointerType?: string
    button?: number
    timeStamp?: number
  },
): PointerEvent => {
  const Ctor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent
  const event = new Ctor(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
    button: init.button ?? 0,
  }) as PointerEvent
  if (typeof PointerEvent !== "function") {
    Object.defineProperty(event, "pointerId", { value: init.pointerId ?? 1, configurable: true })
    Object.defineProperty(event, "pointerType", { value: init.pointerType ?? "mouse", configurable: true })
  } else {
    Object.defineProperty(event, "pointerId", { value: init.pointerId ?? 1, configurable: true })
    Object.defineProperty(event, "pointerType", { value: init.pointerType ?? "mouse", configurable: true })
  }
  if (init.timeStamp !== undefined) {
    Object.defineProperty(event, "timeStamp", { value: init.timeStamp, configurable: true })
  }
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

  return { step, flush, pending: () => queue.size }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("useCamera", () => {
  it("pans with pointer drag and ignores non-primary mouse buttons", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 1)
    const onSettle = vi.fn()

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(0.5)
      const { panning } = useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center, scale, panning }
    })

    await act(async () => {
      canvas.dispatchEvent(
        makePointerEvent("pointerdown", { clientX: 100, clientY: 100, button: 2, timeStamp: 0 }),
      )
      canvas.dispatchEvent(
        makePointerEvent("pointermove", { clientX: 140, clientY: 120, button: 2, timeStamp: 16 }),
      )
    })
    expect(result.current.panning).toBe(false)
    expect(result.current.center).toEqual([0, 0])

    await act(async () => {
      canvas.dispatchEvent(
        makePointerEvent("pointerdown", { clientX: 100, clientY: 100, button: 0, timeStamp: 0 }),
      )
      canvas.dispatchEvent(
        makePointerEvent("pointermove", { clientX: 140, clientY: 120, button: 0, timeStamp: 16 }),
      )
    })
    expect(result.current.panning).toBe(true)

    await raf.step()
    expect(result.current.center[0]).toBeCloseTo(-0.8, 5)
    expect(result.current.center[1]).toBeCloseTo(0.4, 5)

    await act(async () => {
      canvas.dispatchEvent(
        makePointerEvent("pointerup", { clientX: 140, clientY: 120, button: 0, timeStamp: 400 }),
      )
    })
    expect(result.current.panning).toBe(false)
    await raf.flush()
    expect(onSettle).toHaveBeenCalledTimes(1)
  })

  it("produces zero glide after pausing at least 80 ms before release", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 1)
    const onSettle = vi.fn()

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(1)
      useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center }
    })

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerdown", { clientX: 0, clientY: 0, timeStamp: 0 }))
    })
    for (let i = 1; i <= 5; i++) {
      await act(async () => {
        canvas.dispatchEvent(
          makePointerEvent("pointermove", { clientX: i * 20, clientY: 0, timeStamp: i * 16 }),
        )
      })
      await raf.step()
    }
    expect(result.current.center[0]).toBeCloseTo(-4, 5)

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerup", { clientX: 100, clientY: 0, timeStamp: 180 }))
    })
    const framesAfterRelease = await raf.flush()
    expect(framesAfterRelease).toBe(1)
    expect(result.current.center[0]).toBeCloseTo(-4, 5)
    expect(onSettle).toHaveBeenCalledTimes(1)
  })

  it("ignores a 1 px twitch after a long pause without starting a glide", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 1)
    const onSettle = vi.fn()

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(1)
      useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center }
    })

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerdown", { clientX: 0, clientY: 0, timeStamp: 0 }))
    })
    for (let i = 1; i <= 5; i++) {
      await act(async () => {
        canvas.dispatchEvent(
          makePointerEvent("pointermove", { clientX: i * 20, clientY: 0, timeStamp: i * 16 }),
        )
      })
      await raf.step()
    }

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointermove", { clientX: 101, clientY: 0, timeStamp: 560 }))
      canvas.dispatchEvent(makePointerEvent("pointerup", { clientX: 101, clientY: 0, timeStamp: 560 }))
    })
    const framesAfterRelease = await raf.flush()
    expect(framesAfterRelease).toBe(1)
    expect(result.current.center[0]).toBeCloseTo(-4.04, 5)
    expect(onSettle).toHaveBeenCalledTimes(1)
  })

  it("glides after a fast flick and stops on a new pointer press", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 1)
    const onSettle = vi.fn()

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(0.5)
      useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center }
    })

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerdown", { clientX: 0, clientY: 0, timeStamp: 0 }))
      canvas.dispatchEvent(makePointerEvent("pointermove", { clientX: 80, clientY: 0, timeStamp: 80 }))
    })
    await raf.step()
    const centerAtRelease = result.current.center[0]

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerup", { clientX: 80, clientY: 0, timeStamp: 80 }))
    })
    const frames = await raf.flush()
    expect(frames).toBeGreaterThan(20)
    expect(result.current.center[0]).toBeLessThan(centerAtRelease - 3.5)
    expect(onSettle).toHaveBeenCalledTimes(1)

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerdown", { clientX: 0, clientY: 0, timeStamp: 1000 }))
      canvas.dispatchEvent(makePointerEvent("pointermove", { clientX: 80, clientY: 0, timeStamp: 1080 }))
    })
    await raf.step()
    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerup", { clientX: 80, clientY: 0, timeStamp: 1080 }))
    })
    await raf.step()
    const stoppedCenter = result.current.center[0]
    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerdown", { clientX: 80, clientY: 0, timeStamp: 1120 }))
    })
    await raf.step()
    expect(result.current.center[0]).toBeCloseTo(stoppedCenter, 5)
  })

  it("zooms smoothly anchored under the cursor while accounting for canvas border", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 1)
    const onSettle = vi.fn()

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(0.5)
      useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center, scale }
    })

    const clientX = 1 + 200 + 100
    const clientY = 1 + 150 - 50

    await act(async () => {
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, clientX, clientY }))
    })
    await raf.flush()

    const expectedScale = 0.5 * Math.exp(0.1)
    expect(result.current.scale).toBeCloseTo(expectedScale, 6)
    expect(result.current.center[0] + (100 * result.current.scale) / 25).toBeCloseTo(2, 5)
    expect(result.current.center[1] + (50 * result.current.scale) / 25).toBeCloseTo(1, 5)
    expect(onSettle).toHaveBeenCalledTimes(1)
  })

  it("accumulates multiple wheel notches and respects min/max scale limits", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 1)
    const onSettle = vi.fn()

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(0.5)
      useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { scale }
    })

    await act(async () => {
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, clientX: 201, clientY: 151 }))
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, clientX: 201, clientY: 151 }))
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: -50, clientX: 201, clientY: 151 }))
    })
    await raf.flush()
    expect(result.current.scale).toBeCloseTo(0.5 * Math.exp(0.15), 6)

    const limitCanvas = makeCanvas(400, 300, 1)
    const limitHook = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(limitCanvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(100)
      useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { scale }
    })
    await act(async () => {
      limitCanvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, clientX: 201, clientY: 151 }))
    })
    expect(raf.pending()).toBe(0)
    expect(limitHook.result.current.scale).toBe(100)
  })

  it("snaps wheel zoom using a relative epsilon at extreme small and large scales", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 1)

    const small = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(0.02)
      useCamera(ref, center, setCenter, scale, setScale, () => {})
      return { scale }
    })

    const targetSmall = 0.02 * Math.exp(-0.1)
    await act(async () => {
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, clientX: 201, clientY: 151 }))
    })
    let prevScale = small.result.current.scale
    let lastStepJump = 0
    while (await raf.step()) {
      lastStepJump = Math.abs(small.result.current.scale - prevScale)
      prevScale = small.result.current.scale
    }
    expect(small.result.current.scale).toBeCloseTo(targetSmall, 10)
    expect((200 * lastStepJump) / targetSmall).toBeLessThan(1)

    const large = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(100)
      useCamera(ref, center, setCenter, scale, setScale, () => {})
      return { scale }
    })
    const targetLarge = 100 * Math.exp(-0.1)
    await act(async () => {
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, clientX: 201, clientY: 151 }))
    })
    await raf.flush()
    expect(large.result.current.scale).toBeCloseTo(targetLarge, 6)
  })

  it("pinch-zooms anchored under both fingers and transitions back to pan without glide", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(600, 400, 0)
    const onSettle = vi.fn()

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(1)
      useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center, scale }
    })

    await act(async () => {
      canvas.dispatchEvent(
        makePointerEvent("pointerdown", {
          pointerId: 1,
          pointerType: "touch",
          clientX: 200,
          clientY: 200,
          timeStamp: 0,
        }),
      )
      canvas.dispatchEvent(
        makePointerEvent("pointerdown", {
          pointerId: 2,
          pointerType: "touch",
          clientX: 300,
          clientY: 200,
          timeStamp: 10,
        }),
      )
      canvas.dispatchEvent(
        makePointerEvent("pointermove", {
          pointerId: 1,
          pointerType: "touch",
          clientX: 150,
          clientY: 200,
          timeStamp: 20,
        }),
      )
      canvas.dispatchEvent(
        makePointerEvent("pointermove", {
          pointerId: 2,
          pointerType: "touch",
          clientX: 350,
          clientY: 200,
          timeStamp: 20,
        }),
      )
    })
    await raf.step()
    expect(result.current.scale).toBeCloseTo(0.5, 5)
    expect(result.current.center[0]).toBeCloseTo(-1, 5)

    await act(async () => {
      canvas.dispatchEvent(
        makePointerEvent("pointerup", {
          pointerId: 2,
          pointerType: "touch",
          clientX: 350,
          clientY: 200,
          timeStamp: 30,
        }),
      )
      canvas.dispatchEvent(
        makePointerEvent("pointerup", {
          pointerId: 1,
          pointerType: "touch",
          clientX: 150,
          clientY: 200,
          timeStamp: 35,
        }),
      )
    })
    const frames = await raf.flush()
    expect(frames).toBe(1)
    expect(result.current.center[0]).toBeCloseTo(-1, 5)
    expect(onSettle).toHaveBeenCalledTimes(1)
  })

  it("blocks panning while disabled and stops an active zoom when disabled turns true", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 1)

    const { result, rerender } = await renderHook(
      (props?: { disabled: boolean }) => {
        const ref = useRef<HTMLCanvasElement | null>(canvas)
        const [center, setCenter] = useState<[number, number]>([0, 0])
        const [scale, setScale] = useState(0.5)
        useCamera(ref, center, setCenter, scale, setScale, () => {}, props?.disabled ?? false)
        return { center, scale }
      },
      { initialProps: { disabled: false } },
    )

    await act(async () => {
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, clientX: 201, clientY: 151 }))
    })
    await raf.step()
    const scaleMidZoom = result.current.scale
    expect(scaleMidZoom).toBeGreaterThan(0.5)

    await rerender({ disabled: true })
    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerdown", { clientX: 100, clientY: 100, timeStamp: 0 }))
      canvas.dispatchEvent(makePointerEvent("pointermove", { clientX: 200, clientY: 150, timeStamp: 16 }))
    })
    await raf.flush()
    expect(result.current.scale).toBeCloseTo(scaleMidZoom, 6)
    expect(result.current.center[0]).toBeCloseTo(0, 6)
  })

  it("adopts external prop updates when idle before the next gesture", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 0)

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([0, 0])
      const [scale, setScale] = useState(0.5)
      useCamera(ref, center, setCenter, scale, setScale, () => {})
      return { center, scale, setCenter, setScale }
    })

    await act(async () => {
      result.current.setCenter([5, -3])
      result.current.setScale(1)
    })

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerdown", { clientX: 100, clientY: 100, timeStamp: 0 }))
      canvas.dispatchEvent(makePointerEvent("pointermove", { clientX: 125, clientY: 100, timeStamp: 16 }))
    })
    await raf.step()
    expect(result.current.center[0]).toBeCloseTo(4, 5)
    expect(result.current.center[1]).toBeCloseTo(-3, 5)
  })

  it("animates camera smoothly to a target center and scale over 1000 ms and settles", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 0)
    const onSettle = vi.fn()

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([5, -4])
      const [scale, setScale] = useState(4)
      const { animateTo } = useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center, scale, animateTo }
    })

    await act(async () => {
      result.current.animateTo([0, 0], 0.5)
    })
    expect(raf.pending()).toBe(1)

    let prevX = result.current.center[0]
    let prevScale = result.current.scale
    let prevScreenOffset = prevX / prevScale
    for (let i = 0; i < 15; i++) {
      await raf.step()
      expect(result.current.center[0]).toBeLessThan(prevX)
      expect(result.current.scale).toBeLessThan(prevScale)
      expect(result.current.center[0] / result.current.scale).toBeLessThan(prevScreenOffset)
      prevX = result.current.center[0]
      prevScale = result.current.scale
      prevScreenOffset = prevX / prevScale
    }
    expect(result.current.center[0]).toBeGreaterThan(0)
    expect(result.current.scale).toBeGreaterThan(0.5)
    expect(onSettle).not.toHaveBeenCalled()

    await act(async () => {
      result.current.animateTo([0, 0], 0.5)
    })
    await raf.step()
    expect(result.current.center[0]).toBeLessThan(prevX)

    const remaining = await raf.flush()
    expect(remaining).toBeGreaterThan(30)
    expect(result.current.center).toEqual([0, 0])
    expect(result.current.scale).toBe(0.5)
    expect(onSettle).toHaveBeenCalledTimes(1)
  })

  it("stops a reset animation immediately when interrupted by pointer press or wheel zoom", async () => {
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 0)

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([4, 0])
      const [scale, setScale] = useState(1)
      const { animateTo } = useCamera(ref, center, setCenter, scale, setScale, () => {})
      return { center, scale, animateTo }
    })

    await act(async () => {
      result.current.animateTo([0, 0], 0.5)
    })
    for (let i = 0; i < 6; i++) {
      await raf.step()
    }
    const midX = result.current.center[0]
    const midScale = result.current.scale
    expect(midX).toBeGreaterThan(0.5)
    expect(midX).toBeLessThan(3.5)

    await act(async () => {
      canvas.dispatchEvent(makePointerEvent("pointerdown", { clientX: 200, clientY: 150, timeStamp: 100 }))
      canvas.dispatchEvent(makePointerEvent("pointerup", { clientX: 200, clientY: 150, timeStamp: 200 }))
    })
    await raf.flush()
    expect(result.current.center[0]).toBeCloseTo(midX, 5)
    expect(result.current.scale).toBeCloseTo(midScale, 5)

    await act(async () => {
      result.current.animateTo([0, 0], 0.5)
    })
    for (let i = 0; i < 6; i++) {
      await raf.step()
    }
    const midWheelScale = result.current.scale
    await act(async () => {
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, clientX: 200, clientY: 150 }))
    })
    await raf.flush()
    expect(result.current.scale).toBeCloseTo(midWheelScale * Math.exp(0.1), 5)
  })

  it("jumps immediately to target without animation frames under reduced motion", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query === "(prefers-reduced-motion: reduce)",
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    )
    const raf = installFakeRaf()
    const canvas = makeCanvas(400, 300, 0)
    const onSettle = vi.fn()

    const { result } = await renderHook(() => {
      const ref = useRef<HTMLCanvasElement | null>(canvas)
      const [center, setCenter] = useState<[number, number]>([4, -2])
      const [scale, setScale] = useState(2)
      const { animateTo } = useCamera(ref, center, setCenter, scale, setScale, onSettle)
      return { center, scale, animateTo }
    })

    await act(async () => {
      result.current.animateTo([0, 0], 0.5)
    })
    expect(raf.pending()).toBe(0)
    expect(result.current.center).toEqual([0, 0])
    expect(result.current.scale).toBe(0.5)
    expect(onSettle).toHaveBeenCalledTimes(1)
  })
})
