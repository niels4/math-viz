import "#src/style/global.css"
import { describe, expect, it } from "vitest"

import { style_vars } from "#src/style/style_vars.module.css"
import { isBrowser, render } from "#test"

import { SettingsMenu } from "./SettingsMenu"

const openMenu = () => document.querySelector("[popover]:popover-open")

describe("the settings menu", () => {
  it.runIf(isBrowser())("opens below the gear and to its right on a phone in landscape", async () => {
    const screen = await render(
      <div className={`mobile ${style_vars}`}>
        <SettingsMenu />
      </div>,
    )
    const gear = screen.getByRole("button", { name: "Settings" })
    expect(openMenu()).toBeNull()

    await gear.click()
    const gearBox = gear.element().getBoundingClientRect()
    await expect.poll(() => openMenu()?.getBoundingClientRect().left).toBe(gearBox.left)
    expect(openMenu()?.getBoundingClientRect().top).toBeGreaterThan(gearBox.bottom)
  })

  it.runIf(isBrowser())(
    "scrolls instead of squeezing its parts when a landscape phone gets too short",
    async () => {
      const { page } = await import("vitest/browser")
      await page.viewport(844, 402)
      const screen = await render(
        <div className={`mobile ${style_vars}`}>
          <SettingsMenu />
        </div>,
      )
      const partHeights = () =>
        [...(openMenu()?.children ?? [])].map((part) => (part instanceof HTMLElement ? part.offsetHeight : 0))
      const overflow = () => {
        const menu = openMenu()
        return menu === null ? 0 : menu.scrollHeight - menu.clientHeight
      }

      await screen.getByRole("button", { name: "Settings" }).click()
      await expect.poll(() => openMenu()?.getBoundingClientRect().bottom).toBeLessThanOrEqual(402)
      expect(overflow()).toBe(0)
      const roomy = partHeights()

      await page.viewport(844, 300)
      await expect.poll(() => openMenu()?.getBoundingClientRect().bottom).toBeLessThanOrEqual(300)
      expect(partHeights()).toEqual(roomy)
      expect(overflow()).toBeGreaterThan(0)
    },
  )
})
