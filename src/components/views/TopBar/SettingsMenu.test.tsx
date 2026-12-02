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
})
