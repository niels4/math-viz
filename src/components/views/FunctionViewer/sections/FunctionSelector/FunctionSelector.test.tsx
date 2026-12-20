import { describe, expect, it } from "vitest"

import { appThemeClasses } from "#src/state/useAppTheme.ts"
import { act, isBrowser, render, toElement } from "#test"

import { FunctionViewerParamsProvider } from "../../state/FunctionViewerParamsProvider"
import type { InitialFunctionViewerValues } from "../../state/paramsContext"
import { FunctionSelector } from "./FunctionSelector"

import styleVars from "#src/style/style_vars.module.css"

const renderSelector = async (initial?: InitialFunctionViewerValues) =>
  render(
    <FunctionViewerParamsProvider initial={initial}>
      <div className={`${appThemeClasses["arctic-ice"]} ${styleVars.style_vars}`} style={{ width: "360px" }}>
        <FunctionSelector />
      </div>
    </FunctionViewerParamsProvider>,
  )

describe("FunctionSelector", () => {
  it("selects sin x by default and switches functions while updating the readout", async () => {
    const screen = await renderSelector({ a: 2, b: 1, h: 1, k: -3, p: 2 })

    const x1 = screen.getByRole("radio", { name: "x" })
    const x2 = screen.getByRole("radio", { name: "x²" })
    const x3 = screen.getByRole("radio", { name: "x³" })
    const sinx = screen.getByRole("radio", { name: "sin x" })
    const readout = toElement(screen.getByTestId("function-readout"))
    const form = toElement(screen.getByTestId("function-form"))

    await expect.element(sinx).toBeChecked()
    expect(toElement(x1)).not.toBeChecked()
    expect(toElement(x2)).not.toBeChecked()
    expect(toElement(x3)).not.toBeChecked()

    await x1.click()
    await expect.element(x1).toBeChecked()
    expect(readout.textContent).toContain("2.00")
    expect(form.textContent).not.toContain("²")
    expect(form.textContent).not.toContain("³")

    await x2.click()
    await expect.element(x2).toBeChecked()
    expect(form.textContent).toContain("²")

    await sinx.click()
    await expect.element(sinx).toBeChecked()
    expect(readout.textContent).toContain("sin")
    expect(form.textContent).toContain("sin")

    await x3.click()
    await expect.element(x3).toBeChecked()
    expect(form.textContent).toContain("³")
  })

  it.runIf(isBrowser())("supports keyboard arrow navigation across radio options", async () => {
    const { userEvent } = await import("vitest/browser")
    const screen = await renderSelector()

    const x2 = screen.getByRole("radio", { name: "x²" })
    const x3 = screen.getByRole("radio", { name: "x³" })
    const sinx = screen.getByRole("radio", { name: "sin x" })

    await expect.element(sinx).toBeChecked()
    await act(async () => {
      toElement(sinx).focus()
    })

    await userEvent.keyboard("{ArrowLeft}")
    await expect.element(x3).toBeChecked()

    await userEvent.keyboard("{ArrowLeft}")
    await expect.element(x2).toBeChecked()

    await userEvent.keyboard("{ArrowRight}")
    await expect.element(x3).toBeChecked()
  })

  it.runIf(isBrowser())("applies desktop, portrait phone, and landscape phone layouts", async () => {
    const screen = await render(
      <FunctionViewerParamsProvider>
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
      </FunctionViewerParamsProvider>,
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
