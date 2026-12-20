import { getDefaultStore } from "jotai"
import { afterEach, describe, expect, it, vi } from "vitest"

import { appThemeClasses } from "#src/state/useAppTheme"
import { act, isBrowser, render, selectionMayStart } from "#test"

import { FunctionViewerParamsProvider } from "../state/FunctionViewerParamsProvider"
import { createLocalFunctionViewerParams, type InitialFunctionViewerValues } from "../state/paramsContext"
import { hoverAtom, jumpsAtom, litAtom } from "../state/state"
import { TransformTags } from "./TransformTags"

import "#src/style/global.css"
import styleVars from "#src/style/style_vars.module.css"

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

const pointerEvent = (type: string, init: { clientX: number; clientY: number; pointerId?: number }) => {
  const Ctor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent
  const event = new Ctor(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX,
    clientY: init.clientY,
    button: 0,
  }) as PointerEvent
  Object.defineProperty(event, "pointerId", { value: init.pointerId ?? 1, configurable: true })
  return event
}

afterEach(() => {
  const store = getDefaultStore()
  store.set(hoverAtom, ["a"], false)
  store.set(hoverAtom, ["b"], false)
  store.set(hoverAtom, ["h"], false)
  store.set(hoverAtom, ["k"], false)
  store.set(jumpsAtom, [])
})

describe("TransformTags", () => {
  it("hides tags on desktop and renders all four slider tags on mobile", async () => {
    await setViewport(1440, 900)
    const screen = await render(
      <FunctionViewerParamsProvider initial={{ a: 2, h: 1, k: -3 }}>
        <div className={styleVars.style_vars} style={{ position: "relative", width: 400, height: 600 }}>
          <TransformTags />
        </div>
      </FunctionViewerParamsProvider>,
    )

    expect(screen.container.querySelectorAll('[role="slider"]')).toHaveLength(0)

    await setViewport(402, 874)
    await expect.poll(() => screen.container.querySelectorAll('[role="slider"]').length).toBe(4)

    const tagK = screen.container.querySelector('[data-param="k"]') as HTMLDivElement
    const tagA = screen.container.querySelector('[data-param="a"]') as HTMLDivElement
    const tagH = screen.container.querySelector('[data-param="h"]') as HTMLDivElement
    const tagB = screen.container.querySelector('[data-param="b"]') as HTMLDivElement

    expect(tagK.getAttribute("aria-label")).toBe("y shift")
    expect(tagK.getAttribute("aria-valuetext")).toBe("−3.00")
    expect(tagK.tabIndex).toBe(0)
    expect(tagA.getAttribute("aria-label")).toBe("y scale")
    expect(tagA.getAttribute("aria-valuetext")).toBe("2.00")
    expect(tagH.getAttribute("aria-label")).toBe("x shift")
    expect(tagH.getAttribute("aria-valuetext")).toBe("1.00")
    expect(tagB.getAttribute("aria-label")).toBe("x scale")
    expect(tagB.getAttribute("aria-valuetext")).toBe("1.00")

    await screen.unmount()
  })

  it("swipes vertical and horizontal tags with 2-decimal text, shows tape, and flushes on release", async () => {
    await setViewport(402, 874)
    const onKFlush = vi.fn()
    const onHFlush = vi.fn()
    const params = createLocalFunctionViewerParams({ a: 2, h: 1, k: -3 }, { k: onKFlush, h: onHFlush })
    const screen = await render(
      <FunctionViewerParamsProvider params={params}>
        <div className={styleVars.style_vars} style={{ position: "relative", width: 402, height: 633 }}>
          <TransformTags />
        </div>
      </FunctionViewerParamsProvider>,
    )

    const tagK = screen.container.querySelector('[data-param="k"]') as HTMLDivElement
    expect(tagK.getAttribute("aria-valuetext")).toBe("−3.00")

    await act(() => {
      tagK.dispatchEvent(pointerEvent("pointerdown", { clientX: 30, clientY: 250 }))
    })
    expect(selectionMayStart(tagK)).toBe(false)
    expect(tagK.getAttribute("data-mode")).toBeNull()

    await act(() => {
      tagK.dispatchEvent(pointerEvent("pointermove", { clientX: 30, clientY: 190 }))
    })
    expect(tagK.getAttribute("data-mode")).toBe("coarse")
    expect(tagK.getAttribute("aria-valuetext")).toBe("−1.80")
    expect(tagK.querySelector('[data-mode="coarse"]')).not.toBeNull()
    expect(onKFlush).not.toHaveBeenCalled()

    await act(() => {
      tagK.dispatchEvent(pointerEvent("pointerup", { clientX: 30, clientY: 190 }))
    })
    expect(tagK.getAttribute("data-mode")).toBeNull()
    expect(tagK.querySelector('[data-mode="coarse"]')).toBeNull()
    expect(onKFlush).toHaveBeenCalledTimes(1)

    const tagH = screen.container.querySelector('[data-param="h"]') as HTMLDivElement
    await act(() => {
      tagH.dispatchEvent(pointerEvent("pointerdown", { clientX: 120, clientY: 590, pointerId: 2 }))
      tagH.dispatchEvent(pointerEvent("pointermove", { clientX: 180, clientY: 590, pointerId: 2 }))
    })
    expect(tagH.getAttribute("data-mode")).toBe("coarse")
    expect(tagH.getAttribute("aria-valuetext")).toBe("2.20")
    expect(onHFlush).not.toHaveBeenCalled()

    await act(() => {
      tagH.dispatchEvent(pointerEvent("pointerup", { clientX: 180, clientY: 590, pointerId: 2 }))
    })
    expect(onHFlush).toHaveBeenCalledTimes(1)

    await screen.unmount()
  })

  it("lights parameter on hover, resets on double-tap and double-click, and nudges on arrow keys", async () => {
    await setViewport(402, 874)
    const initial: InitialFunctionViewerValues = { k: -3, h: 1 }
    const screen = await render(
      <FunctionViewerParamsProvider initial={initial}>
        <div className={styleVars.style_vars} style={{ position: "relative", width: 402, height: 633 }}>
          <TransformTags />
        </div>
      </FunctionViewerParamsProvider>,
    )

    const tagK = screen.container.querySelector('[data-param="k"]') as HTMLDivElement
    const tagH = screen.container.querySelector('[data-param="h"]') as HTMLDivElement
    expect(tagK.getAttribute("aria-valuetext")).toBe("−3.00")

    await act(() => {
      tagK.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }))
    })
    expect(getDefaultStore().get(litAtom)).toEqual(["k"])
    expect(tagK.hasAttribute("data-lit")).toBe(true)

    await act(() => {
      tagK.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }))
    })
    expect(getDefaultStore().get(litAtom)).toEqual([])
    expect(tagK.hasAttribute("data-lit")).toBe(false)

    const store = getDefaultStore()
    await act(() => {
      tagK.dispatchEvent(pointerEvent("pointerdown", { clientX: 20, clientY: 200 }))
      tagK.dispatchEvent(pointerEvent("pointerup", { clientX: 20, clientY: 200 }))
      tagK.dispatchEvent(pointerEvent("pointerdown", { clientX: 24, clientY: 202 }))
      tagK.dispatchEvent(pointerEvent("pointerup", { clientX: 24, clientY: 202 }))
      tagK.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    })
    expect(tagK.getAttribute("aria-valuetext")).toBe("0.00")
    expect(store.get(jumpsAtom)).toEqual([{ param: "k", from: -3, to: 0 }])

    store.set(jumpsAtom, [])
    await act(() => {
      tagH.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))
    })
    expect(tagH.getAttribute("aria-valuetext")).toBe("1.10")

    await act(() => {
      tagH.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    })
    expect(tagH.getAttribute("aria-valuetext")).toBe("0.00")
    expect(store.get(jumpsAtom)).toEqual([{ param: "h", from: 1.1, to: 0 }])

    store.set(jumpsAtom, [])
    await act(() => {
      tagH.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    })
    expect(store.get(jumpsAtom)).toEqual([])

    await screen.unmount()
  })

  it.runIf(isBrowser())(
    "sizes horizontal tape at 240x32 (11px above) and vertical tape at 40x160 (4px right)",
    async () => {
      await setViewport(402, 874)
      const screen = await render(
        <FunctionViewerParamsProvider initial={{ k: -3, h: 1 }}>
          <div
            className={`${styleVars.style_vars} ${appThemeClasses["arctic-ice"]}`}
            style={{ position: "relative", width: 402, height: 633 }}
          >
            <TransformTags />
          </div>
        </FunctionViewerParamsProvider>,
      )

      const tagK = screen.container.querySelector('[data-param="k"]') as HTMLDivElement
      const tagH = screen.container.querySelector('[data-param="h"]') as HTMLDivElement

      await act(() => {
        tagK.dispatchEvent(pointerEvent("pointerdown", { clientX: 30, clientY: 250 }))
        tagK.dispatchEvent(pointerEvent("pointermove", { clientX: 30, clientY: 230 }))
      })
      const tapeK = tagK.querySelector('[data-mode="coarse"]') as HTMLDivElement
      const kTagRect = tagK.getBoundingClientRect()
      const kTapeRect = tapeK.getBoundingClientRect()
      expect(Math.round(kTapeRect.width)).toBe(40)
      expect(Math.round(kTapeRect.height)).toBe(160)
      expect(Math.round(kTapeRect.left - kTagRect.right)).toBe(4)

      await act(() => {
        tagK.dispatchEvent(pointerEvent("pointerup", { clientX: 30, clientY: 230 }))
      })

      await act(() => {
        tagH.dispatchEvent(pointerEvent("pointerdown", { clientX: 120, clientY: 590, pointerId: 2 }))
        tagH.dispatchEvent(pointerEvent("pointermove", { clientX: 140, clientY: 590, pointerId: 2 }))
      })
      const tapeH = tagH.querySelector('[data-mode="coarse"]') as HTMLDivElement
      const hTagRect = tagH.getBoundingClientRect()
      const hTapeRect = tapeH.getBoundingClientRect()
      expect(Math.round(hTapeRect.width)).toBe(240)
      expect(Math.round(hTapeRect.height)).toBe(32)
      expect(Math.round(hTagRect.top - hTapeRect.bottom)).toBe(11)

      await act(() => {
        tagH.dispatchEvent(pointerEvent("pointerup", { clientX: 140, clientY: 590, pointerId: 2 }))
      })

      await screen.unmount()
    },
  )

  it("hides decorative chip and value spans from assistive technologies while exposing slider aria-valuetext", async () => {
    await setViewport(402, 874)
    const screen = await render(
      <FunctionViewerParamsProvider initial={{ func: "x2", a: 2, h: 1, k: -3 }}>
        <TransformTags />
      </FunctionViewerParamsProvider>,
    )

    await expect.element(screen.getByRole("slider", { name: "y shift" })).toBeInTheDocument()
    const tagK = screen.container.querySelector('[role="slider"][aria-label="y shift"]') as HTMLElement
    expect(tagK.getAttribute("aria-valuetext")).toBe("−3.00")
    const hiddenSpans = tagK.querySelectorAll('span[aria-hidden="true"]')
    expect(hiddenSpans).toHaveLength(2)

    await screen.unmount()
  })
})
