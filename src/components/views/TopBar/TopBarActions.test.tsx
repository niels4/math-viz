import { getDefaultStore } from "jotai"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { TopBar } from "#src/components/views/FunctionViewer/TopBar"
import {
  appThemeClasses,
  selectedDarkThemeAtom,
  selectedLightDarkAtom,
  systemColorSchemeAtom,
} from "#src/state/useAppTheme"
import { isBrowser, render, toElement } from "#test"

import "#src/style/global.css"
import { TopBarActions } from "./TopBarActions"

import styleVars from "#src/style/style_vars.module.css"

const resetAtoms = () => {
  localStorage.clear()
  const store = getDefaultStore()
  store.set(selectedLightDarkAtom, "system")
  store.set(selectedDarkThemeAtom, "arctic-ice")
  store.set(systemColorSchemeAtom, "dark")
}

describe("TopBarActions and FunctionViewer TopBar", () => {
  beforeEach(() => {
    resetAtoms()
  })

  afterEach(async () => {
    resetAtoms()
    if (isBrowser()) {
      const { page } = await import("vitest/browser")
      await page.viewport(1440, 900)
    }
  })

  it("renders GitHub link with tip and hides it when hideGithubLink is true", async () => {
    const screen = await render(
      <div className={`${styleVars.style_vars} ${appThemeClasses["arctic-ice"]}`}>
        <TopBarActions />
      </div>,
    )

    const github = toElement(screen.getByRole("link", { name: "GitHub repository" }))
    expect(github).toHaveAttribute("href", "https://github.com/niels4/math-viz")
    expect(github).toHaveAttribute("target", "_blank")
    expect(github).toHaveAttribute("rel", "noreferrer")
    expect(github.querySelector('[role="tooltip"]')?.textContent).toBe("GitHub repository")
    await expect.element(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument()

    await screen.rerender(
      <div className={`${styleVars.style_vars} ${appThemeClasses["arctic-ice"]}`}>
        <TopBarActions hideGithubLink />
      </div>,
    )
    expect(screen.getByRole("link", { name: "GitHub repository" }).query()).toBeNull()
    await expect.element(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument()
  })

  it.runIf(isBrowser())("renders desktop and mobile TopBar layout accurately", async () => {
    const { page } = await import("vitest/browser")
    await page.viewport(1440, 900)

    const screen = await render(
      <div className={`${styleVars.style_vars} ${appThemeClasses["arctic-ice"]}`} style={{ padding: "16px" }}>
        <TopBar />
      </div>,
    )

    const wordmark = toElement(screen.getByRole("link", { name: "MathViz home" }))
    expect(wordmark).toHaveAttribute("href", "#")
    await expect.element(screen.getByRole("heading", { name: "MathViz" })).toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Function Viewer" })).toBeVisible()
    await expect.element(screen.getByText("Functions · Transformations")).toBeVisible()
    await expect.element(screen.getByRole("link", { name: "GitHub repository" })).toBeVisible()

    const bar = wordmark.parentElement!
    expect(Math.round(bar.getBoundingClientRect().height)).toBe(64)

    await page.viewport(874, 402)
    await screen.rerender(
      <div
        className={`${styleVars.style_vars} ${appThemeClasses["arctic-ice"]} mobile`}
        style={{ width: "260px" }}
      >
        <TopBar />
      </div>,
    )

    await expect.poll(() => screen.getByRole("link", { name: "GitHub repository" }).query()).toBeNull()
    expect(Math.round(bar.getBoundingClientRect().height)).toBe(64)
    expect(getComputedStyle(bar.querySelector("h1")!.parentElement!).display).toBe("none")
    await expect.element(screen.getByRole("heading", { name: "MathViz" })).toBeVisible()
  })
})
