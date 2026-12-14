import { getDefaultStore } from "jotai"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { computeVisibleRange } from "#src/components/views/CartesianPlane/state"
import { MINUS } from "#src/util/format"
import { act, render, toElement } from "#test"

import { FunctionViewerParamsProvider } from "../../state/FunctionViewerParamsProvider"
import { createLocalFunctionViewerParams, type InitialFunctionViewerValues } from "../../state/paramsContext"
import { pDraggingAtom, scrubModeAtoms, visibleRangeAtom } from "../../state/state"
import { PRow } from "./PRow"

const store = getDefaultStore()

const initialTestParams: InitialFunctionViewerValues = { func: "x2", a: 2, b: 1, h: 1, k: -3, p: 2 }

const setWindowSize = (width: number, height: number) => {
  Object.defineProperty(window, "innerWidth", { value: width, writable: true, configurable: true })
  Object.defineProperty(window, "innerHeight", { value: height, writable: true, configurable: true })
  window.dispatchEvent(new Event("resize"))
}

const resetState = () => {
  setWindowSize(1440, 900)
  store.set(visibleRangeAtom, computeVisibleRange(1034, 790, [0, 0], 0.5))
  store.set(pDraggingAtom, false)
  store.set(scrubModeAtoms.a, null)
  store.set(scrubModeAtoms.b, null)
  store.set(scrubModeAtoms.h, null)
  store.set(scrubModeAtoms.k, null)
}

const renderPRow = async (initial: InitialFunctionViewerValues = initialTestParams) => {
  const onPFlush = vi.fn()
  const params = createLocalFunctionViewerParams(initial, { p: onPFlush })

  const screen = await render(
    <FunctionViewerParamsProvider params={params}>
      <PRow />
    </FunctionViewerParamsProvider>,
  )
  return {
    screen,
    getParams: () => ({
      func: store.get(params.func.atom),
      a: store.get(params.a.atom),
      b: store.get(params.b.atom),
      h: store.get(params.h.atom),
      k: store.get(params.k.atom),
      p: store.get(params.p.atom),
    }),
    patch: (p: InitialFunctionViewerValues) => {
      if (p.func !== undefined) {
        store.set(params.func.atom, p.func)
      }
      if (p.a !== undefined) {
        store.set(params.a.atom, p.a)
      }
      if (p.b !== undefined) {
        store.set(params.b.atom, p.b)
      }
      if (p.h !== undefined) {
        store.set(params.h.atom, p.h)
      }
      if (p.k !== undefined) {
        store.set(params.k.atom, p.k)
      }
      if (p.p !== undefined) {
        store.set(params.p.atom, p.p)
      }
    },
    onPFlush,
  }
}

beforeEach(() => {
  resetState()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  resetState()
})

describe("PRow", () => {
  it("renders pinned readout, directional off-view side with diagonal vertical tie-break, and scientific notation", async () => {
    const { screen, patch } = await renderPRow()

    expect(screen.getByText("pinned").query()).not.toBeNull()
    const input = toElement(screen.getByLabelText("x of P, value")) as HTMLInputElement
    expect(input.value).toBe("2.00")
    expect(screen.getByText(`${MINUS}1.00`).query()).not.toBeNull()

    await act(async () => {
      patch({ p: 4 })
    })
    expect(screen.getByText("above the view").query()).not.toBeNull()

    await act(async () => {
      patch({ p: 2, k: -40 })
    })
    expect(screen.getByText("below the view").query()).not.toBeNull()

    await act(async () => {
      patch({ func: "sinx", a: 1, h: 0, k: 0, p: -20 })
    })
    expect(screen.getByText("left of the view").query()).not.toBeNull()

    await act(async () => {
      patch({ p: 20 })
    })
    expect(screen.getByText("right of the view").query()).not.toBeNull()

    await act(async () => {
      store.set(visibleRangeAtom, computeVisibleRange(500, 400, [0, 0], 1))
      patch({ func: "x1", k: -2, p: 12 })
    })
    expect(screen.getByText("above the view").query()).not.toBeNull()

    await act(async () => {
      patch({ func: "x3", a: 100, k: 0, p: 20 })
    })
    const sciNumber = toElement(screen.getByText(/8\.00×10/))
    expect(sciNumber.textContent).toBe("8.00×105")
    expect(sciNumber.querySelector("sup")?.textContent).toBe("5")
  })

  it("opens XField, nudges with Arrow keys, validates on Enter, reverts on Escape, and commits on Enter/blur", async () => {
    const { screen, getParams, onPFlush } = await renderPRow()
    const input = toElement(screen.getByLabelText("x of P, value")) as HTMLInputElement
    const slider = toElement(screen.getByRole("slider", { name: "x of P" }))

    await act(async () => {
      input.focus()
    })
    expect(input.getAttribute("data-editing")).toBe("")
    expect(screen.getByText("nudge 0.01").query()).not.toBeNull()

    await act(async () => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }))
    })
    expect(input.value).toBe("2.01")

    await act(async () => {
      await screen.getByLabelText("x of P, value").fill("abc")
    })
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    })
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(screen.getByText("Type a number such as 1.5 ·").query()).not.toBeNull()
    expect(screen.getByText("puts back 2.00").query()).not.toBeNull()

    await act(async () => {
      await screen.getByLabelText("x of P, value").fill("3.5")
    })
    expect(input.getAttribute("aria-invalid")).toBeNull()
    expect(screen.getByText("nudge 0.01").query()).not.toBeNull()

    await act(async () => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    })
    expect(input.getAttribute("data-editing")).toBeNull()
    expect(input.value).toBe("2.00")
    expect(document.activeElement).toBe(slider)
    expect(getParams().p).toBe(2)

    await act(async () => {
      input.focus()
    })
    await act(async () => {
      await screen.getByLabelText("x of P, value").fill("5")
    })
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    })
    expect(input.getAttribute("data-editing")).toBeNull()
    expect(input.value).toBe("5.00")
    expect(document.activeElement).toBe(slider)
    expect(getParams().p).toBe(5)
    expect(onPFlush).toHaveBeenCalled()

    await act(async () => {
      input.focus()
    })
    await act(async () => {
      await screen.getByLabelText("x of P, value").fill("6.5")
    })
    await act(async () => {
      input.blur()
    })
    expect(input.getAttribute("data-editing")).toBeNull()
    expect(input.value).toBe("6.50")

    await act(async () => {
      input.focus()
    })
    await act(async () => {
      await screen.getByLabelText("x of P, value").fill("bad")
    })
    await act(async () => {
      input.blur()
    })
    expect(input.getAttribute("data-editing")).toBeNull()
    expect(input.getAttribute("aria-invalid")).toBeNull()
    expect(input.value).toBe("6.50")
  })

  it("shows the moved badge during transform drags, lingers 600 ms after release, and clears on external changes", async () => {
    vi.useFakeTimers()
    const { screen, patch } = await renderPRow()

    await act(async () => {
      store.set(scrubModeAtoms.k, "coarse")
      patch({ k: -2.2 })
    })
    expect(screen.getByText("moved").query()).not.toBeNull()
    expect(screen.getByText("+0.80").query()).not.toBeNull()

    await act(async () => {
      store.set(scrubModeAtoms.k, null)
    })
    expect(screen.getByText("moved").query()).not.toBeNull()

    await act(async () => {
      vi.advanceTimersByTime(599)
    })
    expect(screen.getByText("moved").query()).not.toBeNull()

    await act(async () => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.getByText("moved").query()).toBeNull()

    await act(async () => {
      store.set(scrubModeAtoms.k, "coarse")
      patch({ k: -1.7 })
    })
    expect(screen.getByText("+0.50").query()).not.toBeNull()

    await act(async () => {
      store.set(scrubModeAtoms.k, null)
      patch({ p: 3 })
    })
    expect(screen.getByText("moved").query()).toBeNull()

    await act(async () => {
      patch({ h: 3 })
    })
    await act(async () => {
      store.set(scrubModeAtoms.b, "coarse")
      patch({ b: 2 })
    })
    expect(screen.getByText("moved").query()).toBeNull()
  })

  it("hides readout on phone and shows Reset all when transforms differ from default", async () => {
    await act(async () => {
      setWindowSize(402, 874)
    })
    const { screen, getParams } = await renderPRow()

    expect(screen.getByLabelText("x of P, value").query()).toBeNull()
    const resetBtn = screen.getByRole("button", { name: "Reset all" })
    expect(resetBtn.query()).not.toBeNull()

    await act(async () => {
      await resetBtn.click()
    })
    expect(screen.getByRole("button", { name: "Reset all" }).query()).toBeNull()
    expect(getParams().a).toBe(1)
    expect(getParams().h).toBe(0)
    expect(getParams().k).toBe(0)
    expect(getParams().p).toBe(2)
  })
})
