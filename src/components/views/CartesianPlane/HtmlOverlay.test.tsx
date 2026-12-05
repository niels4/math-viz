import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { render, updateLocationHash } from "#test"

import { HtmlOverlay } from "./HtmlOverlay"

import styleVars from "#src/style/style_vars.module.css"

beforeEach(async () => {
  await updateLocationHash("#function-viewer")
})

afterEach(async () => {
  await updateLocationHash("#function-viewer")
})

describe("HtmlOverlay", () => {
  it("renders children and hides the reset button at the default view", async () => {
    const screen = await render(
      <div className={styleVars.style_vars} style={{ position: "relative", width: "400px", height: "300px" }}>
        <HtmlOverlay>
          <span>overlay child</span>
        </HtmlOverlay>
      </div>,
    )

    await expect.element(screen.getByText("overlay child")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Reset view to origin" }).query()).toBeNull()
  })

  it("shows the reset button when moved and resets center and scale on click", async () => {
    await updateLocationHash("#function-viewer?center=-2.4000,1.2000&scale=0.581")
    const screen = await render(
      <div className={styleVars.style_vars} style={{ position: "relative", width: "400px", height: "300px" }}>
        <HtmlOverlay />
      </div>,
    )

    const button = screen.getByRole("button", { name: "Reset view to origin" })
    await expect.element(button).toBeInTheDocument()

    await button.click()

    await expect.poll(() => button.query()).toBeNull()
    expect(window.location.hash).toBe("#function-viewer")
  })
})
