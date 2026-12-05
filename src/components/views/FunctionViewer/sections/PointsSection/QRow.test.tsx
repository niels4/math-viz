import { getDefaultStore } from "jotai"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { centerParam, scaleParam } from "#src/components/views/CartesianPlane/queryParams"
import { planeSizeAtom } from "#src/components/views/CartesianPlane/state"
import { act, render, toElement, updateLocationHash } from "#test"

import { aParam, bParam, funcParam, hParam, kParam } from "../../state/queryParams"
import { qXAtom } from "../../state/state"
import { PointsSection } from "./PointsSection"
import { QRow } from "./QRow"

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
  store.set(aParam.atom, 1)
  store.set(bParam.atom, 1)
  store.set(hParam.atom, 0)
  store.set(kParam.atom, -1)
  store.set(qXAtom, null)
}

beforeEach(async () => {
  await updateLocationHash("#function-viewer?func=x2&k=-1")
  resetState()
})

afterEach(async () => {
  resetState()
  await updateLocationHash("#function-viewer")
})

describe("QRow", () => {
  it("renders muted empty readout at rest and updates to pointer coordinates when qXAtom is set", async () => {
    const screen = await render(<QRow />)

    expect(screen.getByText("Q").query()).not.toBeNull()
    expect(screen.getByText("point at the plane").query()).not.toBeNull()
    const emptyReadout = screen.container.querySelector("[data-empty]")
    expect(emptyReadout).not.toBeNull()
    expect(emptyReadout?.getAttribute("aria-hidden")).toBe("true")

    await act(async () => {
      store.set(qXAtom, 1.5)
    })
    expect(screen.getByText("follows your pointer").query()).not.toBeNull()
    expect(screen.getByText("1.50").query()).not.toBeNull()
    expect(screen.getByText("1.25").query()).not.toBeNull()
    expect(screen.container.querySelector("[data-empty]")).toBeNull()

    await act(async () => {
      store.set(funcParam.atom, "sinx")
      store.set(kParam.atom, 0)
      store.set(qXAtom, 1)
    })
    expect(screen.getByText("≈").query()).not.toBeNull()
    expect(screen.getByText("0.84").query()).not.toBeNull()
  })
})

describe("PointsSection", () => {
  it("renders Points title and QRow on desktop and hides QRow on phone", async () => {
    const screen = await render(<PointsSection />)
    const heading = toElement(screen.getByRole("heading", { name: "Points" }))
    expect(heading.tagName).toBe("H2")
    expect(screen.getByText("Q").query()).not.toBeNull()

    await act(async () => {
      setWindowSize(402, 874)
    })
    expect(screen.getByText("Q").query()).toBeNull()
    expect(screen.getByText("P").query()).not.toBeNull()
  })
})
