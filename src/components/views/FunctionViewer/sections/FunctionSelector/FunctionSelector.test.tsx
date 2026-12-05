import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { appThemeClasses } from "#src/state/useAppTheme.ts"
import { act, isBrowser, render, toElement, updateLocationHash } from "#test"

import { FunctionSelector } from "./FunctionSelector"

import styleVars from "#src/style/style_vars.module.css"

const renderSelector = async () =>
  render(
    <div className={`${appThemeClasses["arctic-ice"]} ${styleVars.style_vars}`} style={{ width: "360px" }}>
      <FunctionSelector />
    </div>,
  )

beforeEach(async () => {
  await updateLocationHash("#function-viewer")
})

afterEach(async () => {
  await updateLocationHash("#function-viewer")
})

describe("FunctionSelector", () => {
  it("selects x³ by default and switches functions while updating the URL and readout", async () => {
    await updateLocationHash("#function-viewer?a=2&b=1&h=1&k=-3&p=2")
    const screen = await renderSelector()

    const x1 = screen.getByRole("radio", { name: "x" })
    const x2 = screen.getByRole("radio", { name: "x²" })
    const x3 = screen.getByRole("radio", { name: "x³" })
    const sinx = screen.getByRole("radio", { name: "sin x" })
    const readout = toElement(screen.getByTestId("function-readout"))
    const form = toElement(screen.getByTestId("function-form"))

    await expect.element(x3).toBeChecked()
    expect(toElement(x1)).not.toBeChecked()
    expect(toElement(x2)).not.toBeChecked()
    expect(toElement(sinx)).not.toBeChecked()

    await x1.click()
    await expect.element(x1).toBeChecked()
    expect(window.location.hash).toContain("func=x1")
    expect(window.location.hash).toContain("a=2")
    expect(readout.textContent).toContain("2.00")
    expect(form.textContent).not.toContain("²")
    expect(form.textContent).not.toContain("³")

    await x2.click()
    await expect.element(x2).toBeChecked()
    expect(window.location.hash).toContain("func=x2")
    expect(form.textContent).toContain("²")

    await sinx.click()
    await expect.element(sinx).toBeChecked()
    expect(window.location.hash).toContain("func=sinx")
    expect(readout.textContent).toContain("sin")
    expect(form.textContent).toContain("sin")

    await x3.click()
    await expect.element(x3).toBeChecked()
    expect(window.location.hash).not.toContain("func=")
    expect(window.location.hash).toContain("a=2")
    expect(form.textContent).toContain("³")
  })

  it.runIf(isBrowser())("supports keyboard arrow navigation across radio options", async () => {
    const { userEvent } = await import("vitest/browser")
    const screen = await renderSelector()

    const x2 = screen.getByRole("radio", { name: "x²" })
    const x3 = screen.getByRole("radio", { name: "x³" })
    const sinx = screen.getByRole("radio", { name: "sin x" })

    await expect.element(x3).toBeChecked()
    await act(async () => {
      toElement(x3).focus()
    })

    await userEvent.keyboard("{ArrowRight}")
    await expect.element(sinx).toBeChecked()
    await expect.poll(() => window.location.hash).toBe("#function-viewer?func=sinx")

    await userEvent.keyboard("{ArrowLeft}")
    await expect.element(x3).toBeChecked()
    await expect.poll(() => window.location.hash).toBe("#function-viewer")

    await userEvent.keyboard("{ArrowLeft}")
    await expect.element(x2).toBeChecked()
    await expect.poll(() => window.location.hash).toBe("#function-viewer?func=x2")
  })

  it.runIf(isBrowser())("applies desktop, portrait phone, and landscape phone layouts", async () => {
    const screen = await render(
      <>
        <div
          className={`${appThemeClasses["arctic-ice"]} ${styleVars.style_vars}`}
          style={{ width: "360px" }}
          data-testid="desktop"
        >
          <FunctionSelector />
        </div>
        <div
          className={`${appThemeClasses["arctic-ice"]} ${styleVars.style_vars} mobile`}
          style={{ width: "260px" }}
          data-testid="landscape"
        >
          <FunctionSelector />
        </div>
        <div
          className={`${appThemeClasses["arctic-ice"]} ${styleVars.style_vars} mobile portrait`}
          style={{ width: "402px" }}
          data-testid="portrait"
        >
          <FunctionSelector />
        </div>
      </>,
    )

    const desktopCard = toElement(screen.getByTestId("desktop")).firstElementChild as HTMLElement
    const desktopGrid = desktopCard.querySelector("fieldset > div") as HTMLElement
    await expect.poll(() => getComputedStyle(desktopGrid).gridTemplateColumns.split(" ").length).toBe(4)

    const landscapeCard = toElement(screen.getByTestId("landscape")).firstElementChild as HTMLElement
    const landscapeTitle = landscapeCard.querySelector("legend") as HTMLElement
    const landscapeGrid = landscapeCard.querySelector("fieldset > div") as HTMLElement
    expect(getComputedStyle(landscapeTitle).display).toBe("none")
    expect(getComputedStyle(landscapeGrid).gridTemplateColumns.split(" ").length).toBe(2)

    const portraitCard = toElement(screen.getByTestId("portrait")).firstElementChild as HTMLElement
    const portraitTitle = portraitCard.querySelector("legend") as HTMLElement
    const portraitGrid = portraitCard.querySelector("fieldset > div") as HTMLElement
    expect(getComputedStyle(portraitTitle).display).toBe("none")
    expect(getComputedStyle(portraitGrid).gridTemplateColumns.split(" ").length).toBe(4)
  })
})
