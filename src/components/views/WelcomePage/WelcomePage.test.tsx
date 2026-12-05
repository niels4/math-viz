import { afterEach, describe, expect, it, vi } from "vitest"

import { appThemeClasses } from "#src/state/useAppTheme"
import { isBrowser, render, toElement } from "#test"

import "#src/style/global.css"
import { WelcomePage } from "./WelcomePage"

import styleVars from "#src/style/style_vars.module.css"

const mockReducedMotion = (reduced: boolean) => {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: reduced && query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  )
}

const renderWelcome = () =>
  render(
    <div className={`${styleVars.style_vars} ${appThemeClasses["arctic-ice"]}`}>
      <WelcomePage />
    </div>,
  )

describe("WelcomePage", () => {
  afterEach(async () => {
    vi.restoreAllMocks()
    if (isBrowser()) {
      const { page } = await import("vitest/browser")
      await page.viewport(1440, 900)
    }
  })

  it("renders title, description, CTA, parameter chips, hero link, and developer link", async () => {
    mockReducedMotion(true)
    const raf = vi.spyOn(window, "requestAnimationFrame")

    const screen = await renderWelcome()

    const root = toElement(screen.getByTestId("root-view"))
    expect(root.querySelector("h1")?.textContent).toBe("MathViz")
    expect(root.textContent).toContain(
      "A demonstration of interactive UI elements with plotted functions that you can drag and stretch.",
    )

    const cta = toElement(screen.getByRole("link", { name: "Open the Function Viewer" }))
    expect(cta.getAttribute("href")).toBe("#function-viewer")

    const devLink = toElement(screen.getByRole("link", { name: "Developer pages" }))
    expect(devLink.getAttribute("href")).toBe("#dev")

    const heroLink = root.querySelector('a[href="#function-viewer"][aria-hidden="true"]')
    expect(heroLink).not.toBeNull()
    expect(heroLink?.getAttribute("tabindex")).toBe("-1")
    expect(heroLink?.querySelector("canvas")).not.toBeNull()

    const chipParams = Array.from(root.querySelectorAll("[data-param]")).map((el) => ({
      param: el.getAttribute("data-param"),
      text: el.textContent,
    }))
    expect(chipParams).toEqual([
      { param: "a", text: "a" },
      { param: "k", text: "k" },
      { param: "b", text: "b" },
      { param: "h", text: "h" },
    ])
    expect(root.textContent).toContain("Pick a function, then change")
    expect(root.textContent).toContain("to apply shifting and scaling transforms")
    expect(raf).not.toHaveBeenCalled()
  })

  it.runIf(isBrowser())(
    "fits wide and stacked viewports on whole-pixel paper steps without scrollbars",
    async () => {
      mockReducedMotion(true)
      const { page } = await import("vitest/browser")

      await page.viewport(1440, 900)
      const screen = await renderWelcome()
      const root = toElement(screen.getByTestId("root-view"))
      const canvas = root.querySelector("canvas")
      if (!canvas) {
        throw new Error("Expected hero canvas")
      }

      const expectedFit = (w: number, h: number) => {
        const stacked = h > w && w < 1440
        const designW = stacked ? 920 : 1440
        const designH = stacked ? 1500 : 900
        const fitted = Math.min(1, w / designW, h / designH)
        const step = 50 * window.devicePixelRatio
        return fitted < 1 ? Math.floor(fitted * step + 1e-9) / step : 1
      }

      await expect.poll(() => Number(root.style.getPropertyValue("--fit"))).toBe(1)
      expect(root.hasAttribute("data-stacked")).toBe(false)
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth)
      expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight)
      const wideRect = canvas.getBoundingClientRect()
      expect(wideRect.width).toBeCloseTo(840, 1)
      expect(wideRect.height).toBeCloseTo(520, 1)

      await page.viewport(1024, 640)
      const smallFit = expectedFit(1024, 640)
      await expect.poll(() => Number(root.style.getPropertyValue("--fit"))).toBeCloseTo(smallFit, 6)
      expect(root.hasAttribute("data-stacked")).toBe(false)
      expect(Number.isInteger(Math.round(smallFit * 50 * window.devicePixelRatio * 1e6) / 1e6)).toBe(true)
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth)
      expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight)
      const smallRect = canvas.getBoundingClientRect()
      expect(smallRect.width).toBeCloseTo(840 * smallFit, 1)
      expect(smallRect.height).toBeCloseTo(520 * smallFit, 1)

      await page.viewport(402, 874)
      const stackedFit = expectedFit(402, 874)
      await expect.poll(() => Number(root.style.getPropertyValue("--fit"))).toBeCloseTo(stackedFit, 6)
      expect(root.getAttribute("data-stacked")).toBe("true")
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth)
      expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight)
      const stackedRect = canvas.getBoundingClientRect()
      expect(stackedRect.width).toBeCloseTo(840 * stackedFit, 1)
      expect(stackedRect.height).toBeCloseTo(520 * stackedFit, 1)
    },
  )
})
