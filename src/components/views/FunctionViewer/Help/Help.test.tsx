import { getDefaultStore } from "jotai"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { act, isBrowser, render, toElement, updateLocationHash } from "#test"

import { FunctionViewer } from "../FunctionViewer"
import { helpShownAtom } from "../state"

const windowSize = async (width: number, height: number) => {
  if (isBrowser()) {
    const { page } = await import("vitest/browser")
    await page.viewport(width, height)
  }
}

beforeEach(async () => {
  await windowSize(1440, 900)
})

afterEach(async () => {
  getDefaultStore().set(helpShownAtom, false)
  await updateLocationHash("")
})

describe("the Show Help button", () => {
  it("shows a tip for each section and the grid, looking pressed, until it is clicked again", async () => {
    const screen = await render(<FunctionViewer />)
    const button = screen.getByRole("button", { name: "Show Help" })
    await expect.element(button).toHaveAttribute("aria-pressed", "false")
    expect(document.body.textContent).not.toContain("Pick a function")

    await button.click()
    await expect.element(button).toHaveAttribute("aria-pressed", "true")
    await expect.element(screen.getByText(/^Pick a function/)).toBeVisible()
    await expect.element(screen.getByText(/^These rows stretch and move the curve/)).toBeVisible()
    await expect.element(screen.getByText(/^P sits on the curve/)).toBeVisible()
    await expect.element(screen.getByText(/^Drag the grid to pan/)).toBeVisible()

    await button.click()
    await expect.element(button).toHaveAttribute("aria-pressed", "false")
    expect(document.body.textContent).not.toContain("Pick a function")
    expect(document.body.textContent).not.toContain("These rows stretch")
    expect(document.body.textContent).not.toContain("P sits on the curve")
    expect(document.body.textContent).not.toContain("Drag the grid")
  })

  it("hides the Function tip at a press or a key anywhere else", async () => {
    const screen = await render(<FunctionViewer />)
    const button = screen.getByRole("button", { name: "Show Help" })
    const box = toElement(screen.getByLabelText("y scale", { exact: true }))

    await button.click()
    await expect.element(screen.getByText(/^Pick a function/)).toBeVisible()

    act(() => box.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, button: 0, bubbles: true })))
    await expect.element(button).toHaveAttribute("aria-pressed", "false")
    expect(document.body.textContent).not.toContain("Pick a function")

    await button.click()
    await expect.element(screen.getByText(/^Pick a function/)).toBeVisible()

    act(() => box.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })))
    await expect.element(button).toHaveAttribute("aria-pressed", "false")
    expect(document.body.textContent).not.toContain("Pick a function")
  })

  it.runIf(isBrowser())(
    "shrinks to its icon when the window gets too narrow for its label beside the title",
    async () => {
      const screen = await render(<FunctionViewer />)
      const button = toElement(screen.getByRole("button", { name: "Show Help" }))
      const subtitle = toElement(screen.getByText("Functions · Transformations"))
      const buttonWidth = () => button.getBoundingClientRect().width
      const subtitleCutOff = () => subtitle.scrollWidth - subtitle.clientWidth
      await expect.poll(buttonWidth).toBeGreaterThan(40)

      await windowSize(500, 900)
      await expect.poll(buttonWidth).toBe(40)
      expect(subtitleCutOff()).toBe(0)

      await windowSize(400, 900)
      await expect.poll(subtitleCutOff).toBeGreaterThan(0)
      expect(buttonWidth()).toBe(40)
    },
  )
})
