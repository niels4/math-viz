import { afterEach, describe, expect, it } from "vitest"

import routes from "#generated/routes"
import { Router } from "#src/components/router/Router"
import { isBrowser, render, toElement, updateLocationHash } from "#test"

import { DevContents } from "./DevContents"
import { figmaPage, rustAppPage, rustRepoPage } from "./phases"

import styleVars from "#src/style/style_vars.module.css"

afterEach(async () => {
  await updateLocationHash("")
})

describe("Developer pages", () => {
  it("opens Step 1 from the contents page, steps through all 5 steps, and returns to all steps", async () => {
    await updateLocationHash("dev")
    const screen = await render(<Router routes={routes} />)

    await expect.element(screen.getByRole("heading", { name: "How I built MathViz" })).toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Concept & Prototype", level: 2 })).toBeVisible()
    await expect
      .element(screen.getByRole("heading", { name: "Figma & Anti-Jank Specs", level: 2 }))
      .toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Gemini Web App", level: 2 })).toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Mobile & Touch", level: 2 })).toBeVisible()
    await expect
      .element(screen.getByRole("heading", { name: "Native & Multi-Platform", level: 2 }))
      .toBeVisible()

    await screen.getByRole("link", { name: /^Concept art, tokens, and first prototype/ }).click()
    await expect.element(screen.getByRole("heading", { name: "Concept & Prototype", level: 1 })).toBeVisible()
    expect(window.location.hash).toBe("#dev/concept")

    await screen.getByRole("link", { name: "Step 2 · Figma & Anti-Jank Specs →" }).click()
    await expect
      .element(screen.getByRole("heading", { name: "Figma & Anti-Jank Specs", level: 1 }))
      .toBeVisible()
    expect(window.location.hash).toBe("#dev/figma")

    await screen.getByRole("link", { name: "Step 3 · Gemini Web App →" }).click()
    await expect.element(screen.getByRole("heading", { name: "Gemini Web App", level: 1 })).toBeVisible()
    expect(window.location.hash).toBe("#dev/web-app")

    await screen.getByRole("link", { name: "Step 4 · Mobile & Touch →" }).click()
    await expect.element(screen.getByRole("heading", { name: "Mobile & Touch", level: 1 })).toBeVisible()
    expect(window.location.hash).toBe("#dev/mobile")

    await screen.getByRole("link", { name: "Step 5 · Native & Multi-Platform →" }).click()
    await expect
      .element(screen.getByRole("heading", { name: "Native & Multi-Platform", level: 1 }))
      .toBeVisible()
    expect(window.location.hash).toBe("#dev/native")

    await screen.getByRole("link", { name: "← Step 4 · Mobile & Touch" }).click()
    await expect.element(screen.getByRole("heading", { name: "Mobile & Touch", level: 1 })).toBeVisible()
    expect(window.location.hash).toBe("#dev/mobile")

    await screen.getByRole("link", { name: "All steps" }).click()
    await expect.element(screen.getByRole("heading", { name: "How I built MathViz" })).toBeVisible()
    expect(window.location.hash).toBe("#dev")
  })

  it("returns to the contents from the Developer pages title on a step page", async () => {
    await updateLocationHash("dev/mobile")
    const screen = await render(<Router routes={routes} />)

    await expect.element(screen.getByRole("heading", { name: "Mobile & Touch", level: 1 })).toBeVisible()

    await screen.getByRole("link", { name: "Developer pages" }).click()
    await expect.element(screen.getByRole("heading", { name: "How I built MathViz" })).toBeVisible()
    expect(window.location.hash).toBe("#dev")
  })

  it("renders concept art, font and color labs, and the live React prototype inside Step 1", async () => {
    await updateLocationHash("dev/concept")
    const screen = await render(<Router routes={routes} />)

    await expect.element(screen.getByRole("heading", { name: "Concept art", level: 2 })).toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Typography", level: 2 })).toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Color themes", level: 2 })).toBeVisible()
    await expect
      .element(screen.getByRole("heading", { name: "Interactive prototype", level: 2 }))
      .toBeVisible()

    await expect
      .element(screen.getByRole("link", { name: /^Numbers and math · 15 fonts/ }))
      .toHaveAttribute("href", "dev/progression/02-fonts/lab/fonts/galleries/mathviz-numerals.html")
    await expect
      .element(screen.getByRole("link", { name: /^MathViz themes · 6 themes/ }))
      .toHaveAttribute("href", "dev/progression/03-colors/lab/colors/galleries/math-viz.html")

    await expect.element(screen.getByRole("heading", { name: "Function Transforms" })).toBeVisible()
    expect(window.location.hash).toBe("#dev/concept")
  })

  it("links Step 2 to the Function Viewer page in Figma at top and bottom, and shows anti-jank rules", async () => {
    await updateLocationHash("dev/figma")
    const screen = await render(<Router routes={routes} />)

    await expect
      .element(screen.getByRole("heading", { name: "Instructions to avoid janky behavior", level: 2 }))
      .toBeVisible()
    await expect.element(screen.getByText("Fixed readout height")).toBeVisible()
    await expect.element(screen.getByText("80 ms motion window for flicks")).toBeVisible()

    for (const name of ["Open the design in Figma", "Open the final spec in Figma"]) {
      const link = screen.getByRole("link", { name })
      await expect.element(link).toHaveAttribute("href", figmaPage)
      await expect.element(link).toHaveAttribute("target", "_blank")
    }
  })

  it("shows architecture, verification, and live app links in Step 3", async () => {
    await updateLocationHash("dev/web-app")
    const screen = await render(<Router routes={routes} />)

    await expect
      .element(screen.getByRole("heading", { name: "Architecture built to stay clear", level: 2 }))
      .toBeVisible()
    await expect
      .element(screen.getByRole("heading", { name: "Automated anti-jank verification", level: 2 }))
      .toBeVisible()
    await expect.element(screen.getByText("Page-owned query parameters")).toBeVisible()
    await expect.element(screen.getByText("Realistic hand-motion tests")).toBeVisible()
    await expect
      .element(screen.getByRole("link", { name: "Open the Function Viewer" }))
      .toHaveAttribute("href", "#function-viewer")
  })

  it("shows portrait, landscape, and touch guard details in Step 4", async () => {
    await updateLocationHash("dev/mobile")
    const screen = await render(<Router routes={routes} />)

    await expect
      .element(screen.getByRole("heading", { name: "Phone portrait & swipeable tags", level: 2 }))
      .toBeVisible()
    await expect.element(screen.getByRole("heading", { name: "Phone landscape", level: 2 })).toBeVisible()
    await expect
      .element(screen.getByRole("heading", { name: "Touch interactions & iOS Safari guards", level: 2 }))
      .toBeVisible()
    await expect.element(screen.getByText("Axis-aligned swipe tags")).toBeVisible()
    await expect.element(screen.getByText("Long-press & callout suppression")).toBeVisible()
  })

  it("shows desktop, mobile emulator, architecture, and Rust + WASM links in Step 5", async () => {
    await updateLocationHash("dev/native")
    const screen = await render(<Router routes={routes} />)

    await expect
      .element(screen.getByRole("heading", { name: "Desktop & WebAssembly builds", level: 2 }))
      .toBeVisible()
    await expect
      .element(screen.getByRole("heading", { name: "iOS Simulator & Android Emulator", level: 2 }))
      .toBeVisible()
    await expect
      .element(
        screen.getByRole("heading", { name: "Rust + SDL3 architecture & multi-agent workflow", level: 2 }),
      )
      .toBeVisible()
    await expect.element(screen.getByText("iOS Simulator (iPhone 17 Pro)")).toBeVisible()
    await expect.element(screen.getByText("Android Emulator (arm64-v8a)")).toBeVisible()
    await expect.element(screen.getByText("Sans-IO Rust core & thin FFI shell")).toBeVisible()

    const appLinks = screen.getByRole("link", { name: "Open the Rust + WASM app" })
    await expect.element(appLinks.first()).toHaveAttribute("href", rustAppPage)
    await expect.element(appLinks.first()).toHaveAttribute("target", "_blank")

    const repoLink = screen.getByRole("link", { name: "View math-viz-rust on GitHub" })
    await expect.element(repoLink).toHaveAttribute("href", rustRepoPage)
    await expect.element(repoLink).toHaveAttribute("target", "_blank")
  })

  it("links straight to Figma from the contents page", async () => {
    await updateLocationHash("dev")
    const screen = await render(<Router routes={routes} />)

    const link = screen.getByRole("link", { name: "Open the design in Figma" })
    await expect.element(link).toHaveAttribute("href", figmaPage)
    await expect.element(link).toHaveAttribute("target", "_blank")
  })

  it.runIf(isBrowser())("opens Step 4 at its top from a card low on the contents page", async () => {
    const { page } = await import("vitest/browser")
    await page.viewport(1440, 700)
    await updateLocationHash("dev")
    const screen = await render(<Router routes={routes} />)

    const card = screen.getByRole("link", { name: /^Phone layouts and touch ergonomics/ })
    await expect.element(card).toBeVisible()
    card.element().scrollIntoView()
    expect(window.scrollY).toBeGreaterThan(0)

    await card.click()
    await expect.element(screen.getByRole("heading", { name: "Mobile & Touch", level: 1 })).toBeVisible()
    expect(window.scrollY).toBe(0)
  })

  it.runIf(isBrowser())(
    "leaves a 16 px margin around the contents page on a phone and on a desktop",
    async () => {
      const { page } = await import("vitest/browser")
      await page.viewport(844, 390)
      const screen = await render(
        <div className={styleVars.style_vars}>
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
