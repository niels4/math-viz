import "#src/style/global.css"
import { afterEach, describe, expect, it } from "vitest"

import { style_vars } from "#src/style/style_vars.module.css"
import { theme } from "#src/style/themes/mathviz_arctic_ice.module.css"
import { MINUS } from "#src/util/format.ts"
import { act, isBrowser, render, toElement, updateLocationHash } from "#test"

import { FunctionReadout } from "../sections/FunctionSelector/FunctionReadout"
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

const point = (el: HTMLElement, type: "pointerover" | "pointerout") =>
  act(() => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse" })))

const rulerOf = (tag: HTMLElement) => tag.querySelector("svg")?.parentElement ?? null

const labelsOf = (tag: HTMLElement) =>
  [...tag.querySelectorAll("svg text")].map((label) => ({
    text: label.textContent,
    box: label.getBoundingClientRect(),
  }))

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

  it("lights a tag and its term in the readout while the pointer is on the tag", async () => {
    await phonePortrait()
    await updateLocationHash("#?func=x2&k=-1.25")
    const screen = await render(
      <>
        <FunctionReadout />
        <TransformTags />
      </>,
    )
    const shift = toElement(screen.getByRole("slider", { name: "y shift" }))
    await expect.element(shift).toHaveAttribute("aria-valuetext", `${MINUS}1.25`)
    const readout = toElement(screen.getByTestId("function-readout"))
    const term = toElement(readout.querySelector('[data-param="k"]'))
    expect(shift.hasAttribute("data-lit")).toBe(false)
    expect(term.hasAttribute("data-lit")).toBe(false)

    point(shift, "pointerover")
    expect(shift.hasAttribute("data-lit")).toBe(true)
    expect(term.hasAttribute("data-lit")).toBe(true)

    point(shift, "pointerout")
    expect(shift.hasAttribute("data-lit")).toBe(false)
    expect(term.hasAttribute("data-lit")).toBe(false)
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

  it.runIf(isBrowser())("stands y shift's ruler upright beside its tag while a finger swipes", async () => {
    await phonePortrait()
    const screen = await render(
      <div className={`${theme} ${style_vars}`}>
        <TransformTags />
      </div>,
    )
    const shift = toElement(screen.getByRole("slider", { name: "y shift" }))
    await expect.element(shift).toHaveAttribute("aria-valuetext", "0.00")
    expect(rulerOf(shift)).toBeNull()

    pointer("pointerdown", shift, 200, 400)
    pointer("pointermove", shift, 200, 399)
    pointer("pointermove", shift, 200, 350)
    await expect.element(shift).toHaveAttribute("aria-valuetext", "1.00")
    const tag = shift.getBoundingClientRect()
    const ruler = rulerOf(shift)?.getBoundingClientRect()
    expect(ruler?.width).toBe(40)
    expect(ruler?.height).toBe(160)
    expect(ruler?.left).toBe(tag.right + 4)
    expect((ruler?.top ?? 0) + 80).toBe(tag.top + tag.height / 2)
    const labels = labelsOf(shift).toSorted((p, q) => p.box.top - q.box.top)
    expect(labels.map((label) => label.text)).toEqual(["2", "1", "0"])
    expect(labels.every((label) => label.box.height > label.box.width)).toBe(true)

    pointer("pointerup", shift, 200, 350)
    await expect.poll(() => rulerOf(shift)).toBeNull()
  })

  it.runIf(isBrowser())("lays x shift's ruler above its tag while a finger swipes", async () => {
    await phonePortrait()
    const screen = await render(
      <div className={`${theme} ${style_vars}`}>
        <TransformTags />
      </div>,
    )
    const shift = toElement(screen.getByRole("slider", { name: "x shift" }))
    await expect.element(shift).toHaveAttribute("aria-valuetext", "0.00")

    pointer("pointerdown", shift, 150, 700)
    pointer("pointermove", shift, 151, 700)
    pointer("pointermove", shift, 200, 700)
    await expect.element(shift).toHaveAttribute("aria-valuetext", "1.00")
    const tag = shift.getBoundingClientRect()
    const ruler = rulerOf(shift)?.getBoundingClientRect()
    expect(ruler?.width).toBe(240)
    expect(ruler?.height).toBe(32)
    expect(ruler?.bottom).toBe(tag.top - 11)
    expect((ruler?.left ?? 0) + 120).toBe(tag.left + tag.width / 2)
    const labels = labelsOf(shift).toSorted((p, q) => p.box.left - q.box.left)
    expect(labels.map((label) => label.text)).toEqual(
      ["-1", "0", "1", "2", "3"].map((t) => t.replace("-", MINUS)),
    )

    pointer("pointerup", shift, 200, 700)
    await expect.poll(() => rulerOf(shift)).toBeNull()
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
