import { afterEach, describe, expect, it } from "vitest"

import { isBrowser, render, updateLocationHash } from "#test"

describe("main", () => {
  afterEach(async () => {
    await updateLocationHash("")
  })

  it("renders root, function-viewer, and not-found views via hash routing", async () => {
    const screen = await render(<div data-testid="root" id="root" />)
    await import("./main.tsx")

    await updateLocationHash("")
    await expect.element(screen.getByTestId("root-view")).toBeVisible()
    if (isBrowser()) {
      await expect.poll(() => document.body.className.trim()).not.toBe("")
    }

    await updateLocationHash("#function-viewer")
    await expect.element(screen.getByTestId("function-viewer-view")).toBeVisible()

    await updateLocationHash("#not-a-route")
    await expect.element(screen.getByTestId("not-found-view")).toBeVisible()
  })
})
