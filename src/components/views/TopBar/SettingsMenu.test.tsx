import { afterEach, describe, expect, it } from "vitest"

import { isBrowser, render } from "#test"

import { SettingsMenu } from "./SettingsMenu"

let fullscreenElement: Element | null = null

const browserWithFullscreen = (enabled: boolean) => {
  const showAs = (element: Element | null) => async () => {
    fullscreenElement = element
    document.dispatchEvent(new Event("fullscreenchange"))
  }
  Object.defineProperty(document, "fullscreenEnabled", { value: enabled, configurable: true })
  Object.defineProperty(document, "fullscreenElement", { get: () => fullscreenElement, configurable: true })
  document.documentElement.requestFullscreen = showAs(document.documentElement)
  document.exitFullscreen = showAs(null)
}

afterEach(() => {
  fullscreenElement = null
  Reflect.deleteProperty(document, "fullscreenEnabled")
  Reflect.deleteProperty(document, "fullscreenElement")
  Reflect.deleteProperty(document.documentElement, "requestFullscreen")
  Reflect.deleteProperty(document, "exitFullscreen")
})

describe("the settings menu's full screen button", () => {
  it.runIf(isBrowser())("puts the page in full screen, then offers the way back out", async () => {
    browserWithFullscreen(true)
    const screen = await render(<SettingsMenu />)
    await screen.getByRole("button", { name: "Settings" }).click()

    await screen.getByRole("button", { name: "Enter full screen" }).click()
    expect(fullscreenElement).toBe(document.documentElement)

    await screen.getByRole("button", { name: "Exit full screen" }).click()
    expect(fullscreenElement).toBeNull()
    await expect.element(screen.getByRole("button", { name: "Enter full screen" })).toBeVisible()
  })

  it.runIf(isBrowser())(
    "is left out in a browser that can't go full screen, such as Safari on an iPhone",
    async () => {
      browserWithFullscreen(false)
      const screen = await render(<SettingsMenu />)
      await screen.getByRole("button", { name: "Settings" }).click()

      await expect.element(screen.getByText("Appearance")).toBeVisible()
      expect(document.body.textContent).not.toContain("full screen")
    },
  )
})
