import { getDefaultStore } from "jotai"
import { afterEach, describe, expect, it, vi } from "vitest"

import { localParam } from "#src/components/router/queryParamAtom"
import { act, isBrowser, render, toElement } from "#test"

import { CartesianPlane } from "./CartesianPlane"
import { defaultCenter, defaultScale } from "./constants"
import type { PlotHandle, PlotMarker } from "./draw/drawCartesianPlane"

const makeCanvasPointerEvent = (
  type: string,
  canvas: HTMLCanvasElement,
  init: {
    offsetX: number
    offsetY: number
    pointerId?: number
    pointerType?: string
    button?: number
    timeStamp?: number
  },
): PointerEvent => {
  const rect = canvas.getBoundingClientRect()
  const clientX = rect.left + canvas.clientLeft + init.offsetX
  const clientY = rect.top + canvas.clientTop + init.offsetY
  const Ctor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent
  const event = new Ctor(type, {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
    button: init.button ?? 0,
  }) as PointerEvent
  Object.defineProperty(event, "offsetX", { value: init.offsetX, configurable: true })
  Object.defineProperty(event, "offsetY", { value: init.offsetY, configurable: true })
  Object.defineProperty(event, "pointerId", { value: init.pointerId ?? 1, configurable: true })
  Object.defineProperty(event, "pointerType", { value: init.pointerType ?? "mouse", configurable: true })
  if (init.timeStamp !== undefined) {
    Object.defineProperty(event, "timeStamp", { value: init.timeStamp, configurable: true })
  }
  return event
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("CartesianPlane", () => {
  it("routes hover, drag, cursor states, and plane hover suppression without panning during handle drag", async () => {
    const onHover = vi.fn()
    const onHoverEnd = vi.fn()
    const onPointerDown = vi.fn()
    const onDrag = vi.fn()
    const onPointerUp = vi.fn()
    const onHoverPoint = vi.fn()
    const camera = { center: localParam(defaultCenter), scale: localParam(defaultScale) }

    const handles: PlotHandle[] = [
      {
        point: { x: 0, y: 0 },
        shape: "diamond",
        handlers: { onHover, onHoverEnd, onPointerDown, onDrag, onPointerUp },
      },
    ]

    const screen = await render(
      <div style={{ width: "400px", height: "300px" }}>
        <CartesianPlane
          camera={camera}
          curves={[]}
          handles={handles}
          lines={[]}
          markers={[]}
          onHoverPoint={onHoverPoint}
          overlay={<span>plane overlay</span>}
        />
      </div>,
    )

    await expect.element(screen.getByText("plane overlay")).toBeInTheDocument()
    const canvas = screen.container.querySelector("canvas")
    if (!canvas) {
      throw new Error("Missing canvas")
    }

    const rect = canvas.getBoundingClientRect()
    const cx = Math.floor((rect.width - canvas.clientLeft * 2) / 2)
    const cy = Math.floor((rect.height - canvas.clientTop * 2) / 2)

    expect(canvas.getAttribute("data-cursor")).toBe("pan")

    await act(async () => {
      canvas.dispatchEvent(makeCanvasPointerEvent("pointermove", canvas, { offsetX: cx, offsetY: cy }))
    })
    expect(canvas.getAttribute("data-cursor")).toBe("grab-hover")
    expect(onHover).toHaveBeenCalledTimes(1)
    expect(onHoverPoint).toHaveBeenLastCalledWith(null)

    await act(async () => {
      canvas.dispatchEvent(makeCanvasPointerEvent("pointerdown", canvas, { offsetX: cx, offsetY: cy }))
    })
    expect(canvas.getAttribute("data-cursor")).toBe("grab-active")
    expect(onPointerDown).toHaveBeenCalledTimes(1)

    await act(async () => {
      canvas.dispatchEvent(makeCanvasPointerEvent("pointermove", canvas, { offsetX: cx + 50, offsetY: cy }))
    })
    expect(onDrag).toHaveBeenCalledTimes(1)
    expect(getDefaultStore().get(camera.center.atom)).toEqual([0, 0])

    await act(async () => {
      window.dispatchEvent(makeCanvasPointerEvent("pointerup", canvas, { offsetX: cx + 50, offsetY: cy }))
    })
    expect(onPointerUp).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("button", { name: "Reset view to origin" }).query()).toBeNull()

    await act(async () => {
      canvas.dispatchEvent(makeCanvasPointerEvent("pointermove", canvas, { offsetX: cx + 100, offsetY: cy }))
    })
    expect(onHoverEnd).toHaveBeenCalledTimes(1)
    expect(canvas.getAttribute("data-cursor")).toBe("pan")
    expect(onHoverPoint).toHaveBeenLastCalledWith(expect.objectContaining({ x: expect.any(Number) }))
  })

  it("lets later markers beat overlapping handles and uses 48 px touch hit boxes", async () => {
    const handleDown = vi.fn()
    const markerDown = vi.fn()
    const handles: PlotHandle[] = [
      {
        point: { x: 0, y: 0 },
        shape: "square",
        handlers: { onPointerDown: handleDown },
      },
    ]
    const markers: PlotMarker[] = [
      {
        point: { x: 0, y: 0 },
        ink: "ordinal05",
        handlers: { onPointerDown: markerDown },
      },
    ]

    const screen = await render(
      <div style={{ width: "400px", height: "300px" }}>
        <CartesianPlane curves={[]} handles={handles} lines={[]} markers={markers} />
      </div>,
    )
    const canvas = screen.container.querySelector("canvas")
    if (!canvas) {
      throw new Error("Missing canvas")
    }
    const rect = canvas.getBoundingClientRect()
    const cx = Math.floor((rect.width - canvas.clientLeft * 2) / 2)
    const cy = Math.floor((rect.height - canvas.clientTop * 2) / 2)

    await act(async () => {
      canvas.dispatchEvent(
        makeCanvasPointerEvent("pointerdown", canvas, {
          offsetX: cx + 20,
          offsetY: cy,
          pointerType: "touch",
        }),
      )
    })
    expect(markerDown).toHaveBeenCalledTimes(1)
    expect(handleDown).not.toHaveBeenCalled()
  })

  it.runIf(isBrowser())(
    "applies touch guards, cursor styles, and reset button geometry in Chromium",
    async () => {
      const camera = {
        center: localParam<[number, number]>(defaultCenter, { initialValue: [-2.4, 1.2] }),
        scale: localParam(defaultScale),
      }
      const screen = await render(
        <div style={{ width: "400px", height: "300px" }}>
          <CartesianPlane camera={camera} curves={[]} handles={[]} lines={[]} markers={[]} />
        </div>,
      )

      const canvas = screen.container.querySelector("canvas")
      if (!canvas) {
        throw new Error("Missing canvas")
      }
      const canvasStyle = getComputedStyle(canvas)
      expect(canvasStyle.touchAction).toBe("none")
      expect(canvasStyle.userSelect).toBe("none")
      expect(canvasStyle.cursor).toBe("crosshair")

      const button = screen.getByRole("button", { name: "Reset view to origin" })
      await expect.element(button).toBeInTheDocument()
      const buttonRect = toElement(button).getBoundingClientRect()
      expect(Math.round(buttonRect.width)).toBe(36)
      expect(Math.round(buttonRect.height)).toBe(36)
    },
  )

  it("animates camera smoothly back to origin when clicking Reset view to origin", async () => {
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

    const step = async (dt = 1000 / 60) => {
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

    const onCenterFlush = vi.fn()
    const onScaleFlush = vi.fn()
    const camera = {
      center: localParam<[number, number]>(defaultCenter, {
        initialValue: [3, -2],
        onFlush: onCenterFlush,
      }),
      scale: localParam(defaultScale, { initialValue: 2, onFlush: onScaleFlush }),
    }

    const screen = await render(
      <div style={{ width: "400px", height: "300px" }}>
        <CartesianPlane camera={camera} curves={[]} handles={[]} lines={[]} markers={[]} />
      </div>,
    )

    const button = toElement(
      screen.getByRole("button", { name: "Reset view to origin" }),
    ) as HTMLButtonElement
    await act(async () => {
      button.click()
    })

    for (let i = 0; i < 6; i++) {
      await step()
    }
    const store = getDefaultStore()
    const midCenter = store.get(camera.center.atom)
    const midScale = store.get(camera.scale.atom)
    expect(midCenter[0]).toBeGreaterThan(0)
    expect(midCenter[0]).toBeLessThan(3)
    expect(midScale).toBeGreaterThan(defaultScale)
    expect(midScale).toBeLessThan(2)

    let guard = 0
    while (guard < 120 && (await step())) {
      guard++
    }
    expect(store.get(camera.center.atom)).toEqual(defaultCenter)
    expect(store.get(camera.scale.atom)).toBe(defaultScale)
    expect(onCenterFlush).toHaveBeenCalledTimes(1)
    expect(onScaleFlush).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("button", { name: "Reset view to origin" }).query()).toBeNull()
  })
})
