import { getDefaultStore } from "jotai"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { computeVisibleRange } from "#src/components/views/CartesianPlane/state"
import { act, isBrowser, render, selectionMayStart, toElement } from "#test"

import { FunctionViewerParamsProvider } from "../../state/FunctionViewerParamsProvider"
import { createLocalFunctionViewerParams } from "../../state/paramsContext"
import { pDraggingAtom, visibleRangeAtom } from "../../state/state"
import { PointSlider } from "./PointSlider"

const store = getDefaultStore()

const makePointerEvent = (
  type: string,
  init: { clientX: number; clientY?: number; button?: number; pointerId?: number },
): PointerEvent => {
  const Ctor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent
  const event = new Ctor(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX,
    clientY: init.clientY ?? 10,
    button: init.button ?? 0,
  }) as PointerEvent
  Object.defineProperty(event, "pointerId", { value: init.pointerId ?? 1, configurable: true })
  Object.defineProperty(event, "pointerType", { value: "mouse", configurable: true })
  return event
}

const makeRect = (width: number, height: number): DOMRect =>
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

const mockTrackRect = (width = 218) => {
  if (isBrowser()) {
    return
  }
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.getAttribute("role") === "slider" ? makeRect(width, 20) : makeRect(0, 0)
  })
}

const resetState = () => {
  store.set(visibleRangeAtom, computeVisibleRange(500, 400, [0, 0], 0.5))
  store.set(pDraggingAtom, false)
}

beforeEach(() => {
  resetState()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  resetState()
})

describe("PointSlider", () => {
  it("computes inward-rounded aria-valuemin/max and draws zero tick only when zero is in view", async () => {
    mockTrackRect(218)
    store.set(visibleRangeAtom, computeVisibleRange(500, 400, [0.123, 0], 0.5))
    const screen = await render(
      <FunctionViewerParamsProvider>
        <div style={{ width: "218px" }}>
          <PointSlider />
        </div>
      </FunctionViewerParamsProvider>,
    )
    const slider = toElement(screen.getByRole("slider", { name: "x of P" }))
    expect(slider.getAttribute("aria-valuemin")).toBe("-4.87")
    expect(slider.getAttribute("aria-valuemax")).toBe("5.12")
    expect(slider.getAttribute("aria-valuenow")).toBe("2")
    expect(slider.getAttribute("aria-valuetext")).toBe("2.00")

    const trackPaths = () => slider.querySelector("svg")?.querySelectorAll("path").length
    expect(trackPaths()).toBe(2)

    await act(async () => {
      store.set(visibleRangeAtom, computeVisibleRange(500, 400, [20, 0], 0.5))
    })
    expect(slider.getAttribute("aria-valuemin")).toBe("15")
    expect(slider.getAttribute("aria-valuemax")).toBe("25")
    expect(slider.getAttribute("data-parked")).toBe("left")
    expect(trackPaths()).toBe(1)
  })

  it("drags P across the track, suppresses text selection, sets pDraggingAtom, and flushes on release", async () => {
    mockTrackRect(218)
    const onPFlush = vi.fn()
    const params = createLocalFunctionViewerParams(undefined, { p: onPFlush })

    const screen = await render(
      <FunctionViewerParamsProvider params={params}>
        <div style={{ width: "218px" }}>
          <PointSlider />
        </div>
      </FunctionViewerParamsProvider>,
    )
    const slider = toElement(screen.getByRole("slider", { name: "x of P" }))
    const left = slider.getBoundingClientRect().left

    await act(async () => {
      slider.dispatchEvent(makePointerEvent("pointerdown", { clientX: left + 169 }))
    })
    expect(slider.getAttribute("aria-valuenow")).toBe("3")
    expect(slider.getAttribute("data-dragging")).toBe("")
    expect(store.get(pDraggingAtom)).toBe(true)
    expect(selectionMayStart(document.body)).toBe(false)
    expect(onPFlush).not.toHaveBeenCalled()

    await act(async () => {
      slider.dispatchEvent(makePointerEvent("pointermove", { clientX: left + 59 }))
    })
    expect(slider.getAttribute("aria-valuenow")).toBe("-2.5")

    await act(async () => {
      slider.dispatchEvent(makePointerEvent("pointermove", { clientX: left - 400 }))
    })
    expect(slider.getAttribute("aria-valuenow")).toBe("-5")

    await act(async () => {
      slider.dispatchEvent(makePointerEvent("pointerup", { clientX: left - 400 }))
    })
    expect(slider.getAttribute("data-dragging")).toBeNull()
    expect(store.get(pDraggingAtom)).toBe(false)
    expect(selectionMayStart(document.body)).toBe(true)
    expect(onPFlush).toHaveBeenCalledTimes(1)
  })

  it("ignores secondary mouse buttons and tracks 18 px wide or narrower", async () => {
    mockTrackRect(18)
    const screen = await render(
      <FunctionViewerParamsProvider>
        <div style={{ width: "18px" }}>
          <PointSlider />
        </div>
      </FunctionViewerParamsProvider>,
    )
    const slider = toElement(screen.getByRole("slider", { name: "x of P" }))

    await act(async () => {
      slider.dispatchEvent(makePointerEvent("pointerdown", { clientX: 9, button: 0 }))
    })
    expect(store.get(pDraggingAtom)).toBe(false)
    expect(slider.getAttribute("aria-valuenow")).toBe("2")

    mockTrackRect(218)
    const wide = await render(
      <FunctionViewerParamsProvider>
        <div style={{ width: "218px" }}>
          <PointSlider />
        </div>
      </FunctionViewerParamsProvider>,
    )
    const wideSlider = toElement(wide.getByRole("slider", { name: "x of P" }).last())
    await act(async () => {
      wideSlider.dispatchEvent(makePointerEvent("pointerdown", { clientX: 50, button: 2 }))
    })
    expect(store.get(pDraggingAtom)).toBe(false)
  })

  it("supports arrow steps, Shift coarse steps, Home/End, parked indicator tips, and Enter", async () => {
    const onOpenField = vi.fn()
    const screen = await render(
      <FunctionViewerParamsProvider>
        <div style={{ width: "218px" }}>
          <PointSlider onOpenField={onOpenField} />
        </div>
      </FunctionViewerParamsProvider>,
    )
    const slider = toElement(screen.getByRole("slider", { name: "x of P" }))
    slider.focus()

    await act(async () => {
      slider.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
      )
    })
    expect(slider.getAttribute("aria-valuenow")).toBe("2.1")

    await act(async () => {
      slider.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", shiftKey: true, bubbles: true, cancelable: true }),
      )
    })
    expect(slider.getAttribute("aria-valuenow")).toBe("1.1")

    await act(async () => {
      slider.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }))
    })
    expect(slider.getAttribute("aria-valuenow")).toBe("5")
    expect(slider.getAttribute("data-parked")).toBeNull()

    await act(async () => {
      slider.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
      )
    })
    expect(slider.getAttribute("aria-valuenow")).toBe("5.1")
    expect(slider.getAttribute("data-parked")).toBe("right")
    expect(slider.querySelectorAll("span svg path").length).toBe(1)

    await act(async () => {
      slider.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }))
    })
    expect(slider.getAttribute("aria-valuenow")).toBe("-5")
    expect(slider.getAttribute("data-parked")).toBeNull()

    await act(async () => {
      slider.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }),
      )
    })
    expect(slider.getAttribute("aria-valuenow")).toBe("-5.1")
    expect(slider.getAttribute("data-parked")).toBe("left")

    await act(async () => {
      slider.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    })
    expect(onOpenField).toHaveBeenCalledTimes(1)
  })
})
