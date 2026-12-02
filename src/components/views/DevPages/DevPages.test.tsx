import { afterEach, describe, expect, it } from "vitest"

import routes from "#generated/routes.ts"
import { Router } from "#src/components/router/Router.tsx"
import { style_vars } from "#src/style/style_vars.module.css"
import { isBrowser, render, toElement, updateLocationHash } from "#test"

import { DevContents } from "./DevContents"
import { figmaPage, rustRepo } from "./phases"

afterEach(async () => {
  await updateLocationHash("")
})

describe("Developer pages", () => {
  it("opens a phase from its card on the contents page", async () => {
    await updateLocationHash("dev")
    const screen = await render(<Router routes={routes} />)

    await expect.element(screen.getByRole("heading", { name: "How I built MathViz" })).toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Fonts", level: 2 })).toBeVisible()

    await screen.getByRole("link", { name: /^Choosing the fonts/ }).click()
    await expect.element(screen.getByRole("heading", { name: "Fonts", level: 1 })).toBeVisible()
    expect(window.location.hash).toBe("#dev/fonts")
  })

  it("steps from the first phase to the last, then back to the contents", async () => {
    await updateLocationHash("dev/concept")
    const screen = await render(<Router routes={routes} />)

    await expect.element(screen.getByRole("heading", { name: "Concept", level: 1 })).toBeVisible()

    await screen.getByRole("link", { name: "Phase 2 · Fonts →" }).click()
    await expect.element(screen.getByRole("heading", { name: "Fonts", level: 1 })).toBeVisible()

    await screen.getByRole("link", { name: "Phase 3 · Colors →" }).click()
    await expect.element(screen.getByRole("heading", { name: "Colors", level: 1 })).toBeVisible()

    await screen.getByRole("link", { name: "Phase 4 · Prototype →" }).click()
    await expect.element(screen.getByRole("heading", { name: "Prototype", level: 1 })).toBeVisible()

    await screen.getByRole("link", { name: "Phase 5 · Figma →" }).click()
    await expect.element(screen.getByRole("heading", { name: "Figma", level: 1 })).toBeVisible()

    await screen.getByRole("link", { name: "Phase 6 · Development →" }).click()
    await expect.element(screen.getByRole("heading", { name: "Development", level: 1 })).toBeVisible()

    await screen.getByRole("link", { name: "Phase 7 · Rust →" }).click()
    await expect.element(screen.getByRole("heading", { name: "Rust", level: 1 })).toBeVisible()
    await expect.element(screen.getByRole("link", { name: "← Phase 6 · Development" })).toBeVisible()

    await screen.getByRole("link", { name: "All phases" }).click()
    await expect.element(screen.getByRole("heading", { name: "How I built MathViz" })).toBeVisible()
    expect(window.location.hash).toBe("#dev")
  })

  it("returns to the contents from the Developer pages title on a phase", async () => {
    await updateLocationHash("dev/colors")
    const screen = await render(<Router routes={routes} />)

    await expect.element(screen.getByRole("heading", { name: "Colors", level: 1 })).toBeVisible()

    await screen.getByRole("link", { name: "Developer pages" }).click()
    await expect.element(screen.getByRole("heading", { name: "How I built MathViz" })).toBeVisible()
    expect(window.location.hash).toBe("#dev")
  })

  it("runs the first prototype inside the prototype phase", async () => {
    await updateLocationHash("dev/prototype")
    const screen = await render(<Router routes={routes} />)

    await expect.element(screen.getByRole("heading", { name: "Prototype", level: 1 })).toBeVisible()

    await expect.element(screen.getByRole("heading", { name: "Function Transforms" })).toBeVisible()
    expect(window.location.hash).toBe("#dev/prototype")
  })

  it("links the Figma phase to the Function Viewer page in Figma, at the top and the bottom", async () => {
    await updateLocationHash("dev/figma")
    const screen = await render(<Router routes={routes} />)

    await expect.element(screen.getByRole("heading", { name: "Figma", level: 1 })).toBeVisible()

    for (const name of ["Open the design in Figma", "Open Function Viewer v2 in Figma"]) {
      const link = screen.getByRole("link", { name })
      await expect.element(link).toHaveAttribute("href", figmaPage)
      await expect.element(link).toHaveAttribute("target", "_blank")
    }
  })

  it("links straight to Figma from the contents page", async () => {
    await updateLocationHash("dev")
    const screen = await render(<Router routes={routes} />)

    const link = screen.getByRole("link", { name: "Open the design in Figma" })
    await expect.element(link).toHaveAttribute("href", figmaPage)
    await expect.element(link).toHaveAttribute("target", "_blank")
  })

  it("links the Rust phase to its repo on GitHub, at the top and the bottom", async () => {
    await updateLocationHash("dev/rust")
    const screen = await render(<Router routes={routes} />)

    await expect.element(screen.getByRole("heading", { name: "Rust", level: 1 })).toBeVisible()

    for (const name of ["Open the repo on GitHub", "Open math-viz-rust on GitHub"]) {
      const link = screen.getByRole("link", { name })
      await expect.element(link).toHaveAttribute("href", rustRepo)
      await expect.element(link).toHaveAttribute("target", "_blank")
    }
  })

  it("links straight to the Rust repo from the contents page", async () => {
    await updateLocationHash("dev")
    const screen = await render(<Router routes={routes} />)

    const link = screen.getByRole("link", { name: "Open the repo on GitHub" })
    await expect.element(link).toHaveAttribute("href", rustRepo)
    await expect.element(link).toHaveAttribute("target", "_blank")
  })

  it.runIf(isBrowser())("opens a phase at its top from a card low on the contents page", async () => {
    const { page } = await import("vitest/browser")
    await page.viewport(1440, 900)
    await updateLocationHash("dev")
    const screen = await render(<Router routes={routes} />)

    const card = screen.getByRole("link", { name: /^Choosing the colors/ })
    await expect.element(card).toBeVisible()
    card.element().scrollIntoView()
    expect(window.scrollY).toBeGreaterThan(0)

    await card.click()
    await expect.element(screen.getByRole("heading", { name: "Colors", level: 1 })).toBeVisible()
    expect(window.scrollY).toBe(0)
  })

  it.runIf(isBrowser())(
    "leaves a 16 px margin around the contents page on a phone and on a desktop",
    async () => {
      const { page } = await import("vitest/browser")
      await page.viewport(844, 390)
      const screen = await render(
        <div className={style_vars}>
          <DevContents />
        </div>,
      )
      const topBar = toElement(screen.getByRole("link", { name: "MathViz home" })).parentElement
      const margin = () => {
        const pageBox = topBar?.parentElement?.getBoundingClientRect()
        const barBox = topBar?.getBoundingClientRect()
        return pageBox === undefined || barBox === undefined
          ? null
          : [barBox.left - pageBox.left, barBox.top - pageBox.top]
      }
      await expect.poll(margin).toEqual([16, 16])

      await page.viewport(1280, 800)
      await expect.poll(margin).toEqual([16, 16])
    },
  )
})
