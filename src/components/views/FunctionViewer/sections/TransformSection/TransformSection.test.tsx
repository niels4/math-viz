import { getDefaultStore } from "jotai"
import { afterEach, describe, expect, it } from "vitest"

import { act, render } from "#test"

import { FunctionViewerParamsProvider } from "../../state/FunctionViewerParamsProvider"
import { jumpsAtom } from "../../state/state.ts"
import { TransformSection } from "./TransformSection.tsx"

afterEach(() => {
  getDefaultStore().set(jumpsAtom, [])
})

describe("TransformSection", () => {
  it("renders Transform heading and rows in a, k, rule, b, h order with no Reset all at defaults", async () => {
    const { container, unmount } = await render(
      <FunctionViewerParamsProvider>
        <TransformSection />
      </FunctionViewerParamsProvider>,
    )

    expect(container.querySelector("h2")?.textContent).toBe("Transform")
    expect(container.querySelector("button")?.textContent).not.toBe("Reset all")

    const params = [...container.querySelectorAll("[data-param]")].map((el) => el.getAttribute("data-param"))
    expect(params).toEqual(["a", "k", "b", "h"])

    await unmount()
  })

  it("shows Reset all when any parameter differs and resets all four with jumps", async () => {
    const store = getDefaultStore()
    const { container, unmount } = await render(
      <FunctionViewerParamsProvider initial={{ a: 2, h: 1, k: -3 }}>
        <TransformSection />
      </FunctionViewerParamsProvider>,
    )

    const resetAll = [...container.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Reset all"),
    ) as HTMLButtonElement
    expect(resetAll).toBeDefined()

    await act(() => {
      resetAll.click()
    })

    expect(store.get(jumpsAtom)).toEqual([
      { param: "a", from: 2, to: 1 },
      { param: "k", from: -3, to: 0 },
      { param: "b", from: 1, to: 1 },
      { param: "h", from: 1, to: 0 },
    ])
    const remaining = [...container.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Reset all"),
    )
    expect(remaining).toBeUndefined()

    const values = [...container.querySelectorAll("input")].map((i) => i.value)
    expect(values).toEqual(["1.00", "0.00", "1.00", "0.00"])

    await unmount()
  })
})
