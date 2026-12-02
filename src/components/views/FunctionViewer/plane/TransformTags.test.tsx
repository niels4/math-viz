import { afterEach, describe, expect, it } from "vitest"

import { MINUS } from "#src/util/format.ts"
import { act, isBrowser, render, toElement, updateLocationHash } from "#test"

import { TransformTags } from "./TransformTags"

afterEach(async () => {
  await updateLocationHash("")
})

const setViewport = async (width: number, height: number) => {
  if (isBrowser()) {
    const { page } = await import("vitest/browser")
    await page.viewport(width, height)
  } else {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true })
    Object.defineProperty(window, "innerHeight", { value: height, configurable: true })
    window.dispatchEvent(new Event("resize"))
  }
}

const phonePortrait = () => setViewport(402, 852)

const desktop = () => setViewport(1280, 800)

const urlValue = (key: string) => new URLSearchParams(window.location.hash.split("?")[1]).get(key)

const pointer = (type: string, target: HTMLElement, x: number, y: number) =>
  act(() =>
    target.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        pointerType: "touch",
        button: 0,
        buttons: type === "pointerup" ? 0 : 1,
        clientX: x,
        clientY: y,
        bubbles: true,
      }),
    ),
  )

describe("the plane's transform tags", () => {
  it("shows the four values over the plane's edges on a phone", async () => {
    await phonePortrait()
    await updateLocationHash("#?a=2&b=1.5&h=0.75&k=-1.25")
    const screen = await render(<TransformTags />)

    await expect
      .element(screen.getByRole("slider", { name: "y scale" }))
      .toHaveAttribute("aria-valuetext", "2.00")
    await expect
      .element(screen.getByRole("slider", { name: "y shift" }))
      .toHaveAttribute("aria-valuetext", `${MINUS}1.25`)
    await expect
      .element(screen.getByRole("slider", { name: "x scale" }))
      .toHaveAttribute("aria-valuetext", "1.50")
    await expect
      .element(screen.getByRole("slider", { name: "x shift" }))
      .toHaveAttribute("aria-valuetext", "0.75")
  })

  it("shows nothing on a desktop", async () => {
    await desktop()
    await render(<TransformTags />)

    await expect.poll(() => document.querySelectorAll('[role="slider"]').length).toBe(0)
  })

  it("nudges a value with the arrow keys", async () => {
    await phonePortrait()
    const screen = await render(<TransformTags />)
    const shift = toElement(screen.getByRole("slider", { name: "y shift" }))

    act(() => shift.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })))
    await expect.poll(() => urlValue("k")).toBe("0.1")
    await expect
      .element(screen.getByRole("slider", { name: "y shift" }))
      .toHaveAttribute("aria-valuetext", "0.10")
  })

  it("puts a value back on double click", async () => {
    await phonePortrait()
    await updateLocationHash("#?k=2")
    const screen = await render(<TransformTags />)
    const shift = toElement(screen.getByRole("slider", { name: "y shift" }))
    await expect.element(shift).toHaveAttribute("aria-valuetext", "2.00")

    act(() => shift.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })))
    await expect.poll(() => urlValue("k")).toBeNull()
    await expect.element(shift).toHaveAttribute("aria-valuetext", "0.00")
  })

  it.runIf(isBrowser())("raises y shift while a finger moves up, and writes the URL on release", async () => {
    await phonePortrait()
    const screen = await render(<TransformTags />)
    const shift = toElement(screen.getByRole("slider", { name: "y shift" }))
    await expect.element(shift).toHaveAttribute("aria-valuetext", "0.00")

    pointer("pointerdown", shift, 200, 400)
    pointer("pointermove", shift, 200, 399)
    pointer("pointermove", shift, 200, 350)
    await expect.element(shift).toHaveAttribute("aria-valuetext", "1.00")
    expect(shift.hasAttribute("data-lit")).toBe(true)
    expect(urlValue("k")).toBeNull()

    pointer("pointerup", shift, 200, 350)
    await expect.poll(() => urlValue("k")).toBe("1")
    expect(shift.hasAttribute("data-lit")).toBe(false)
  })

  it.runIf(isBrowser())("puts y shift back on a double tap", async () => {
    await phonePortrait()
    await updateLocationHash("#?k=2")
    const screen = await render(<TransformTags />)
    const shift = toElement(screen.getByRole("slider", { name: "y shift" }))
    await expect.element(shift).toHaveAttribute("aria-valuetext", "2.00")

    pointer("pointerdown", shift, 200, 400)
    pointer("pointerup", shift, 200, 400)
    pointer("pointerdown", shift, 200, 400)
    pointer("pointerup", shift, 200, 400)
    await expect.poll(() => urlValue("k")).toBeNull()
    await expect.element(shift).toHaveAttribute("aria-valuetext", "0.00")
  })
})
