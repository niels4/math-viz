import { getDefaultStore } from "jotai"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { computeVisibleRange } from "#src/components/views/CartesianPlane/state"
import { act, render, toElement } from "#test"

import { FunctionViewerParamsProvider } from "../../state/FunctionViewerParamsProvider"
import { createLocalFunctionViewerParams } from "../../state/paramsContext"
import { qXAtom, visibleRangeAtom } from "../../state/state"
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
  store.set(visibleRangeAtom, computeVisibleRange(1034, 790, [0, 0], 0.5))
  store.set(qXAtom, null)
}

beforeEach(() => {
  resetState()
})

afterEach(() => {
  resetState()
})

describe("QRow", () => {
  it("renders muted empty readout at rest and updates to pointer coordinates when qXAtom is set", async () => {
    const params = createLocalFunctionViewerParams({ func: "x2", k: -1 })

    const screen = await render(
      <FunctionViewerParamsProvider params={params}>
        <QRow />
      </FunctionViewerParamsProvider>,
    )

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
      store.set(params.func.atom, "sinx")
      store.set(params.k.atom, 0)
      store.set(qXAtom, 1)
    })
    expect(screen.getByText("≈").query()).not.toBeNull()
    expect(screen.getByText("0.84").query()).not.toBeNull()
  })
})

describe("PointsSection", () => {
  it("renders Points title and QRow on desktop and hides QRow on phone", async () => {
    const screen = await render(
      <FunctionViewerParamsProvider initial={{ func: "x2", k: -1 }}>
        <PointsSection />
      </FunctionViewerParamsProvider>,
    )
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
