import { describe, expect, it, vi } from "vitest"

import { render } from "#test"

import { HtmlOverlay } from "./HtmlOverlay"

import styleVars from "#src/style/style_vars.module.css"

describe("HtmlOverlay", () => {
  it("renders children and hides the reset button when not moved", async () => {
    const onReset = vi.fn()
    const screen = await render(
      <div className={styleVars.style_vars} style={{ position: "relative", width: "400px", height: "300px" }}>
        <HtmlOverlay isMoved={false} onReset={onReset}>
          <span>overlay child</span>
        </HtmlOverlay>
      </div>,
    )

    await expect.element(screen.getByText("overlay child")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Reset view to origin" }).query()).toBeNull()
  })

  it("shows the reset button when moved and calls onReset on click", async () => {
    const onReset = vi.fn()
    const screen = await render(
      <div className={styleVars.style_vars} style={{ position: "relative", width: "400px", height: "300px" }}>
        <HtmlOverlay isMoved={true} onReset={onReset} />
      </div>,
    )

    const button = screen.getByRole("button", { name: "Reset view to origin" })
    await expect.element(button).toBeInTheDocument()

    await button.click()

    expect(onReset).toHaveBeenCalledTimes(1)
  })
})
