import { getDefaultStore } from "jotai"
import { afterEach, describe, expect, it, vi } from "vitest"

import FunctionViewerPage from "#src/pages/function-viewer.page"
import { act, isBrowser, render, toElement, updateLocationHash } from "#test"

import { FunctionViewer } from "./FunctionViewer"
import { hoverAtom, jumpsAtom, litAtom, pDraggingAtom, qXAtom } from "./state/state"

import styleVars from "#src/style/style_vars.module.css"

const mockReducedMotion = (reduced: boolean) => {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: reduced && query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  )
}

const mockAnimationFrames = () => {
  let nextId = 1
  const callbacks = new Map<number, FrameRequestCallback>()

  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    const id = nextId++
    callbacks.set(id, cb)
    return id
  })
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
    callbacks.delete(id)
  })

  const runFrame = async (timestamp: number) => {
    const entries = [...callbacks.entries()]
    callbacks.clear()
    await act(() => {
      for (const [, cb] of entries) {
        cb(timestamp)
      }
    })
  }

  return { runFrame, pendingCount: () => callbacks.size }
}

const makeCanvasPointerEvent = (
  type: string,
  canvas: HTMLCanvasElement,
  offsetX: number,
  offsetY: number,
  pointerId = 1,
): PointerEvent => {
  const rect = canvas.getBoundingClientRect()
  const Ctor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent
  const event = new Ctor(type, {
    bubbles: true,
    cancelable: true,
    clientX: rect.left + canvas.clientLeft + offsetX,
    clientY: rect.top + canvas.clientTop + offsetY,
    button: 0,
  }) as PointerEvent
  Object.defineProperty(event, "offsetX", { value: offsetX, configurable: true })
  Object.defineProperty(event, "offsetY", { value: offsetY, configurable: true })
  Object.defineProperty(event, "pointerId", { value: pointerId, configurable: true })
  Object.defineProperty(event, "pointerType", { value: "mouse", configurable: true })
  return event
}

const setViewport = async (width: number, height: number) => {
  if (isBrowser()) {
    const { page } = await import("vitest/browser")
    await page.viewport(width, height)
  } else {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true })
    Object.defineProperty(window, "innerHeight", { value: height, configurable: true })
  }
  await act(() => {
    window.dispatchEvent(new Event("resize"))
  })
}

afterEach(async () => {
  const store = getDefaultStore()
  store.set(hoverAtom, ["a"], false)
  store.set(hoverAtom, ["b"], false)
  store.set(hoverAtom, ["h"], false)
  store.set(hoverAtom, ["k"], false)
  store.set(hoverAtom, ["h", "k"], false)
  store.set(hoverAtom, ["a", "b"], false)
  store.set(pDraggingAtom, false)
  store.set(qXAtom, null)
  store.set(jumpsAtom, [])
  vi.restoreAllMocks()
  await updateLocationHash("")
})

describe("FunctionViewer", () => {
  it("renders desktop header, sidebar cards, and plane, and cross-highlights rows with readout terms", async () => {
    await setViewport(1440, 900)
    await updateLocationHash("#function-viewer?func=x2&a=2&h=1&k=-3")
    const screen = await render(
      <div className={styleVars.style_vars}>
        <FunctionViewerPage />
      </div>,
    )
    const root = screen.container.querySelector('[data-testid="function-viewer-view"]') as HTMLDivElement

    expect(root.classList.contains("mobile")).toBe(false)
    expect(root.classList.contains("portrait")).toBe(false)
    await expect.element(screen.getByRole("heading", { name: "Function Viewer" })).toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Transform" })).toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Points" })).toBeVisible()
    expect(screen.container.querySelector("canvas")).not.toBeNull()

    const rowA = screen.container.querySelector('[data-param="a"]') as HTMLDivElement
    await act(() => {
      rowA.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }))
    })
    await expect.poll(() => getDefaultStore().get(litAtom)).toEqual(["a"])
    expect(rowA.hasAttribute("data-lit")).toBe(true)

    const litTerms = screen.container.querySelectorAll('span[data-lit][data-param="a"]')
    expect(litTerms.length).toBeGreaterThan(0)

    await act(() => {
      rowA.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }))
    })
    await expect.poll(() => getDefaultStore().get(litAtom)).toEqual([])
    expect(rowA.hasAttribute("data-lit")).toBe(false)

    await screen.unmount()
  })

  it("syncs P input with URL and updates P readout", async () => {
    await setViewport(1440, 900)
    await updateLocationHash("#function-viewer?func=x2&a=2&h=1&k=-3&p=2")
    const screen = await render(
      <div className={styleVars.style_vars}>
        <FunctionViewerPage />
      </div>,
    )

    const pInput = screen.container.querySelector('input[aria-label="x of P, value"]') as HTMLInputElement
    await expect.poll(() => pInput.value).toBe("2.00")

    await act(() => {
      pInput.focus()
    })
    await act(() => {
      pInput.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }))
    })
    await expect.poll(() => pInput.value).toBe("2.01")
    await expect.poll(() => window.location.hash).toContain("p=2.01")

    await screen.unmount()
  })

  it.runIf(isBrowser())(
    "lays out desktop 360px sidebar and plane, and handles plane drags and Q hover",
    async () => {
      await setViewport(1440, 900)
      await updateLocationHash("#function-viewer?func=x2&a=2&h=1&k=-3&p=-1.5")
      const screen = await render(
        <div className={styleVars.style_vars}>
          <FunctionViewerPage />
        </div>,
      )

      const root = screen.container.querySelector('[data-testid="function-viewer-view"]') as HTMLDivElement
      const sidebar = root.children[1] as HTMLElement
      const canvas = screen.container.querySelector("canvas") as HTMLCanvasElement

      await expect.poll(() => Math.round(sidebar.getBoundingClientRect().width)).toBe(360)
      const sidebarStyle = getComputedStyle(sidebar)
      expect(sidebarStyle.marginTop).toBe("0px")
      expect(sidebarStyle.marginLeft).toBe("0px")
      expect(canvas.getBoundingClientRect().left).toBeGreaterThan(sidebar.getBoundingClientRect().right)

      const rect = canvas.getBoundingClientRect()
      const originX = rect.width / 2
      const originY = rect.height / 2
      const pxPerUnit = 50

      const shiftX = originX + 1 * pxPerUnit
      const shiftY = originY - -3 * pxPerUnit

      await act(() => {
        canvas.dispatchEvent(makeCanvasPointerEvent("pointermove", canvas, shiftX, shiftY))
      })
      await expect.poll(() => getDefaultStore().get(litAtom)).toEqual(["h", "k"])

      await act(() => {
        canvas.dispatchEvent(makeCanvasPointerEvent("pointerdown", canvas, shiftX, shiftY))
      })
      await act(() => {
        canvas.dispatchEvent(makeCanvasPointerEvent("pointermove", canvas, shiftX + 50, shiftY - 50))
      })
      await act(() => {
        window.dispatchEvent(makeCanvasPointerEvent("pointerup", canvas, shiftX + 50, shiftY - 50))
      })
      await expect.poll(() => window.location.hash).toContain("h=2")
      await expect.poll(() => window.location.hash).toContain("k=-2")

      const scaleX = originX + 3 * pxPerUnit
      const scaleY = originY
      await act(() => {
        canvas.dispatchEvent(makeCanvasPointerEvent("pointerdown", canvas, scaleX, scaleY))
      })
      await act(() => {
        canvas.dispatchEvent(makeCanvasPointerEvent("pointermove", canvas, scaleX + 50, scaleY - 50))
      })
      await act(() => {
        window.dispatchEvent(makeCanvasPointerEvent("pointerup", canvas, scaleX + 50, scaleY - 50))
      })
      await expect.poll(() => window.location.hash).toContain("b=2")
      await expect.poll(() => window.location.hash).toContain("a=3")

      await updateLocationHash("#function-viewer?func=x2&a=2&h=1&k=-3&p=2")
      await expect.poll(() => window.location.hash).toContain("p=2")
      const pX = originX + 2 * pxPerUnit
      const pY = originY - -1 * pxPerUnit
      await act(() => {
        canvas.dispatchEvent(makeCanvasPointerEvent("pointerdown", canvas, pX, pY))
      })
      expect(getDefaultStore().get(pDraggingAtom)).toBe(true)
      await act(() => {
        canvas.dispatchEvent(makeCanvasPointerEvent("pointermove", canvas, pX + 20, pY))
      })
      await act(() => {
        window.dispatchEvent(makeCanvasPointerEvent("pointerup", canvas, pX + 20, pY))
      })
      expect(getDefaultStore().get(pDraggingAtom)).toBe(false)
      await expect.poll(() => window.location.hash).toContain("p=2.4")

      const emptyX = originX
      const emptyY = originY - 2 * pxPerUnit
      await act(() => {
        canvas.dispatchEvent(makeCanvasPointerEvent("pointermove", canvas, emptyX, emptyY))
      })
      await expect.poll(() => getDefaultStore().get(qXAtom)).toBe(0)

      await act(() => {
        canvas.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }))
      })
      await expect.poll(() => getDefaultStore().get(qXAtom)).toBeNull()

      await screen.unmount()
    },
  )

  it.runIf(isBrowser())(
    "switches to phone portrait and phone landscape layouts with plane tags",
    async () => {
      await setViewport(402, 874)
      await updateLocationHash("#function-viewer?func=x2&a=2&h=1&k=-3")
      const screen = await render(
        <div className={styleVars.style_vars}>
          <FunctionViewerPage />
        </div>,
      )

      const root = screen.container.querySelector('[data-testid="function-viewer-view"]') as HTMLDivElement
      const header = root.children[0] as HTMLElement
      const sidebar = root.children[1] as HTMLElement
      const transformWrapper = sidebar.children[1] as HTMLElement
      const planeWrapper = root.children[2] as HTMLElement
      const pointsSection = sidebar.querySelector(":scope > section") as HTMLElement

      await expect.poll(() => root.classList.contains("mobile")).toBe(true)
      expect(root.classList.contains("portrait")).toBe(true)
      expect(getComputedStyle(header).display).toBe("none")
      expect(getComputedStyle(transformWrapper).display).toBe("none")
      expect(planeWrapper.getBoundingClientRect().top).toBe(0)
      expect(pointsSection.getBoundingClientRect().top).toBeGreaterThan(
        planeWrapper.getBoundingClientRect().bottom,
      )
      expect(planeWrapper.querySelectorAll('[role="slider"]')).toHaveLength(4)

      await setViewport(874, 402)
      await expect.poll(() => root.classList.contains("portrait")).toBe(false)
      expect(root.classList.contains("mobile")).toBe(true)
      expect(getComputedStyle(header).display).not.toBe("none")
      expect(Math.round(header.getBoundingClientRect().width)).toBe(260)
      expect(getComputedStyle(transformWrapper).display).toBe("none")
      expect(planeWrapper.getBoundingClientRect().left).toBeGreaterThan(header.getBoundingClientRect().right)
      expect(planeWrapper.querySelectorAll('[role="slider"]')).toHaveLength(4)

      await screen.unmount()
    },
  )

  it("runs curve switch and flip spring animations via requestAnimationFrame", async () => {
    mockReducedMotion(false)
    const { runFrame, pendingCount } = mockAnimationFrames()
    const firstFrameMs = 1000 / 60

    await setViewport(1440, 900)
    await updateLocationHash("#function-viewer?func=x2&a=2")
    const screen = await render(
      <div className={styleVars.style_vars}>
        <FunctionViewerPage />
      </div>,
    )

    const aInput = toElement(screen.getByLabelText("y scale")) as HTMLInputElement
    await expect.poll(() => aInput.value).toBe("2.00")
    if (pendingCount() > 0) {
      await runFrame(0)
      await runFrame(1000)
    }
    expect(pendingCount()).toBe(0)

    const flipBtn = toElement(screen.getByRole("button", { name: "Flip upside down" })) as HTMLButtonElement
    await act(() => {
      flipBtn.click()
    })

    await expect.poll(() => aInput.value).toBe("−2.00")
    await expect.poll(() => window.location.hash).toContain("a=-2")
    expect(pendingCount()).toBe(1)

    await runFrame(1100)
    await runFrame(1100 + 200 - firstFrameMs)
    expect(pendingCount()).toBe(1)

    await runFrame(1100 + 1000)
    expect(pendingCount()).toBe(0)

    const sinRadio = screen.container.querySelector('input[name="func"][value="sinx"]') as HTMLInputElement
    await act(() => {
      sinRadio.click()
    })

    await expect.poll(() => window.location.hash).toContain("func=sinx")
    expect(pendingCount()).toBe(1)

    await runFrame(2200)
    await runFrame(2200 + 900)
    expect(pendingCount()).toBe(0)

    const aBox = aInput.parentElement as HTMLDivElement
    await act(() => {
      aBox.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    })
    await expect.poll(() => aInput.value).toBe("1.00")
    await expect.poll(() => window.location.hash).not.toContain("a=")
    expect(pendingCount()).toBe(1)

    await runFrame(3200)
    await runFrame(3200 + 200 - firstFrameMs)
    expect(pendingCount()).toBe(1)

    await runFrame(3200 + 1000)
    expect(pendingCount()).toBe(0)

    await screen.unmount()
  })

  it.runIf(isBrowser())(
    "springs the plane scale handle across 1000 ms while the value box flips immediately",
    async () => {
      mockReducedMotion(false)
      const { runFrame, pendingCount } = mockAnimationFrames()

      await setViewport(1440, 900)
      await updateLocationHash("#function-viewer?func=x2&a=2")
      const screen = await render(
        <div className={styleVars.style_vars}>
          <FunctionViewerPage />
        </div>,
      )

      const canvas = screen.container.querySelector("canvas") as HTMLCanvasElement
      const aInput = toElement(screen.getByLabelText("y scale")) as HTMLInputElement
      await expect.poll(() => aInput.value).toBe("2.00")
      if (pendingCount() > 0) {
        await runFrame(0)
        await runFrame(1000)
      }
      expect(pendingCount()).toBe(0)

      const rect = canvas.getBoundingClientRect()
      const originX = rect.width / 2
      const originY = rect.height / 2
      const pxPerUnit = 50

      const flipBtn = toElement(screen.getByRole("button", { name: "Flip upside down" })) as HTMLButtonElement
      await act(() => {
        flipBtn.click()
      })

      await expect.poll(() => aInput.value).toBe("−2.00")
      expect(pendingCount()).toBe(1)

      await act(() => {
        canvas.dispatchEvent(
          makeCanvasPointerEvent("pointermove", canvas, originX + pxPerUnit, originY - 2 * pxPerUnit),
        )
      })
      await expect.poll(() => getDefaultStore().get(litAtom)).toEqual(["a", "b"])

      await act(() => {
        canvas.dispatchEvent(
          makeCanvasPointerEvent("pointermove", canvas, originX + pxPerUnit, originY + 2 * pxPerUnit),
        )
      })
      await expect.poll(() => getDefaultStore().get(litAtom)).toEqual([])

      await runFrame(1100)
      await runFrame(1100 + 1000)
      expect(pendingCount()).toBe(0)

      await act(() => {
        canvas.dispatchEvent(
          makeCanvasPointerEvent("pointermove", canvas, originX + pxPerUnit, originY + 2 * pxPerUnit),
        )
      })
      await expect.poll(() => getDefaultStore().get(litAtom)).toEqual(["a", "b"])

      await screen.unmount()
    },
  )

  it("exposes Transform and Points regions without extra header, aside, or main landmarks", async () => {
    await updateLocationHash("#function-viewer")
    const screen = await render(<FunctionViewerPage />)

    await expect.element(screen.getByRole("region", { name: "Transform" })).toBeInTheDocument()
    await expect.element(screen.getByRole("region", { name: "Points" })).toBeInTheDocument()
    expect(screen.container.querySelector("header, aside, main")).toBeNull()

    await screen.unmount()
  })

  it("renders FunctionViewer standalone from props without reading or writing the URL hash", async () => {
    await setViewport(1440, 900)
    await updateLocationHash("#other-route?func=sinx&a=5")
    const screen = await render(<FunctionViewer initial={{ func: "x2", a: 2, h: 1, k: -3 }} />)

    await expect.element(screen.getByRole("radio", { name: "x²" })).toBeChecked()
    await screen.getByRole("radio", { name: "x" }).click()
    await expect.element(screen.getByRole("radio", { name: "x" })).toBeChecked()
    expect(window.location.hash).toBe("#other-route?func=sinx&a=5")

    await screen.unmount()
  })
})
