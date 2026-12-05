import { getDefaultStore } from "jotai"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { centerParam, scaleParam } from "#src/components/views/CartesianPlane/queryParams"
import { planeSizeAtom } from "#src/components/views/CartesianPlane/state"
import { MINUS } from "#src/util/format"
import { act, render, toElement, updateLocationHash } from "#test"

import { aParam, bParam, funcParam, hParam, kParam, pParam } from "../../state/queryParams"
import { pDraggingAtom, scrubModeAtoms } from "../../state/state"
import { PRow } from "./PRow"

const store = getDefaultStore()

const setWindowSize = (width: number, height: number) => {
  Object.defineProperty(window, "innerWidth", { value: width, writable: true, configurable: true })
  Object.defineProperty(window, "innerHeight", { value: height, writable: true, configurable: true })
  window.dispatchEvent(new Event("resize"))
}

const resetState = () => {
  setWindowSize(1440, 900)
  store.set(planeSizeAtom, { width: 1034, height: 790 })
  store.set(centerParam.atom, [0, 0])
  store.set(scaleParam.atom, 0.5)
  store.set(funcParam.atom, "x2")
  store.set(aParam.atom, 2)
  store.set(bParam.atom, 1)
  store.set(hParam.atom, 1)
  store.set(kParam.atom, -3)
  store.set(pParam.atom, 2)
  store.set(pDraggingAtom, false)
  store.set(scrubModeAtoms.a, null)
  store.set(scrubModeAtoms.b, null)
  store.set(scrubModeAtoms.h, null)
  store.set(scrubModeAtoms.k, null)
}

beforeEach(async () => {
  await updateLocationHash("#function-viewer?func=x2&a=2&h=1&k=-3")
  resetState()
})

afterEach(async () => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  resetState()
  await updateLocationHash("#function-viewer")
})

describe("PRow", () => {
  it("renders pinned readout, directional off-view side with diagonal vertical tie-break, and scientific notation", async () => {
    const screen = await render(<PRow />)

    expect(screen.getByText("pinned").query()).not.toBeNull()
    const input = toElement(screen.getByLabelText("x of P, value")) as HTMLInputElement
    expect(input.value).toBe("2.00")
    expect(screen.getByText(`${MINUS}1.00`).query()).not.toBeNull()

    await act(async () => {
      store.set(pParam.atom, 4)
    })
    expect(screen.getByText("above the view").query()).not.toBeNull()

    await act(async () => {
      store.set(pParam.atom, 2)
      store.set(kParam.atom, -40)
    })
    expect(screen.getByText("below the view").query()).not.toBeNull()

    await act(async () => {
      store.set(funcParam.atom, "sinx")
      store.set(aParam.atom, 1)
      store.set(hParam.atom, 0)
      store.set(kParam.atom, 0)
      store.set(pParam.atom, -20)
    })
    expect(screen.getByText("left of the view").query()).not.toBeNull()

    await act(async () => {
      store.set(pParam.atom, 20)
    })
    expect(screen.getByText("right of the view").query()).not.toBeNull()

    await act(async () => {
      store.set(planeSizeAtom, { width: 500, height: 400 })
      store.set(scaleParam.atom, 1)
      store.set(funcParam.atom, "x1")
      store.set(kParam.atom, -2)
      store.set(pParam.atom, 12)
    })
    expect(screen.getByText("above the view").query()).not.toBeNull()

    await act(async () => {
      store.set(funcParam.atom, "x3")
      store.set(aParam.atom, 100)
      store.set(kParam.atom, 0)
      store.set(pParam.atom, 20)
    })
    const sciNumber = toElement(screen.getByText(/8\.00×10/))
    expect(sciNumber.textContent).toBe("8.00×105")
    expect(sciNumber.querySelector("sup")?.textContent).toBe("5")
  })

  it("opens XField, nudges with Arrow keys, validates on Enter, reverts on Escape, and commits on Enter/blur", async () => {
    const screen = await render(<PRow />)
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
    expect(window.location.hash).toBe("#function-viewer?func=x2&a=2&h=1&k=-3")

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
    expect(window.location.hash).toBe("#function-viewer?func=x2&a=2&h=1&k=-3&p=5")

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
    const screen = await render(<PRow />)

    await act(async () => {
      store.set(scrubModeAtoms.k, "coarse")
      store.set(kParam.atom, -2.2)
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
      store.set(kParam.atom, -1.7)
    })
    expect(screen.getByText("+0.50").query()).not.toBeNull()

    await act(async () => {
      store.set(scrubModeAtoms.k, null)
      store.set(pParam.atom, 3)
    })
    expect(screen.getByText("moved").query()).toBeNull()

    await act(async () => {
      store.set(hParam.atom, 3)
    })
    await act(async () => {
      store.set(scrubModeAtoms.b, "coarse")
      store.set(bParam.atom, 2)
    })
    expect(screen.getByText("moved").query()).toBeNull()
  })

  it("hides readout on phone and shows Reset all when transforms differ from default", async () => {
    await act(async () => {
      setWindowSize(402, 874)
    })
    const screen = await render(<PRow />)

    expect(screen.getByLabelText("x of P, value").query()).toBeNull()
    const resetBtn = screen.getByRole("button", { name: "Reset all" })
    expect(resetBtn.query()).not.toBeNull()

    await act(async () => {
      await resetBtn.click()
    })
    expect(screen.getByRole("button", { name: "Reset all" }).query()).toBeNull()
    expect(store.get(aParam.atom)).toBe(1)
    expect(store.get(hParam.atom)).toBe(0)
    expect(store.get(kParam.atom)).toBe(0)
    expect(store.get(pParam.atom)).toBe(2)
  })
})
