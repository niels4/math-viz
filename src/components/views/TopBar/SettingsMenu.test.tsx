import { getDefaultStore } from "jotai"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  appThemeClasses,
  DARK_THEME_SLUGS,
  LIGHT_THEME_SLUGS,
  selectedDarkThemeAtom,
  selectedLightDarkAtom,
  selectedLightThemeAtom,
  systemColorSchemeAtom,
  useAppTheme,
} from "#src/state/useAppTheme"
import { slugToLabel } from "#src/util/format"

import "#src/style/global.css"
import { act, isBrowser, render, toElement } from "#test"

import { SettingsMenu } from "./SettingsMenu"

import styleVars from "#src/style/style_vars.module.css"

const resetThemeState = () => {
  localStorage.clear()
  const store = getDefaultStore()
  store.set(selectedLightDarkAtom, "system")
  store.set(selectedDarkThemeAtom, "arctic-ice")
  store.set(selectedLightThemeAtom, "educational-warm")
  store.set(systemColorSchemeAtom, "dark")
  localStorage.clear()
}

function ThemedSettingsHost({
  mobile = false,
  portrait = false,
  underlayClick,
}: {
  mobile?: boolean | undefined
  portrait?: boolean | undefined
  underlayClick?: (() => void) | undefined
}) {
  const { themeClass } = useAppTheme()
  const wrapperClass = [styleVars.style_vars, themeClass, mobile ? "mobile" : "", portrait ? "portrait" : ""]
    .filter(Boolean)
    .join(" ")

  return (
    <div className={wrapperClass} style={{ position: "relative", width: "100%", height: "100%" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          width: mobile ? "260px" : "100%",
          height: "64px",
          padding: "0 20px",
          boxSizing: "border-box",
        }}
      >
        <SettingsMenu />
      </div>
      {underlayClick && (
        <button
          type="button"
          onClick={underlayClick}
          style={{
            position: "fixed",
            top: "100px",
            right: "40px",
            width: "240px",
            height: "180px",
          }}
        >
          Underlay action
        </button>
      )}
    </div>
  )
}

describe("SettingsMenu", () => {
  beforeEach(() => {
    resetThemeState()
  })

  afterEach(async () => {
    resetThemeState()
    if (isBrowser()) {
      await Promise.allSettled(document.getAnimations().map((animation) => animation.finished))
      const { page } = await import("vitest/browser")
      await page.viewport(1440, 900)
    }
  })

  it("wires the Settings button to its popover menu and renders status text and developer link", async () => {
    const screen = await render(<ThemedSettingsHost />)

    const button = toElement(screen.getByRole("button", { name: "Settings" }))
    const menuId = button.getAttribute("popovertarget")
    expect(menuId).toBeTruthy()

    const menu = document.getElementById(menuId!)
    expect(menu).not.toBeNull()
    expect(menu?.getAttribute("popover")).toBe("auto")
    await expect.element(screen.getByText("Your system is dark right now.")).toBeInTheDocument()
    expect(menu?.querySelector('a[href="#dev"]')?.textContent).toBe("Developer pages")
  })

  it.runIf(isBrowser())(
    "switches appearance, updates status message, and persists dark and light themes independently",
    async () => {
      const screen = await render(<ThemedSettingsHost />)

      await screen.getByRole("button", { name: "Settings" }).click()
      const menu = document.getElementById(
        toElement(screen.getByRole("button", { name: "Settings" })).getAttribute("popovertarget")!,
      )!
      await Promise.allSettled(menu.getAnimations().map((animation) => animation.finished))
      await expect.element(screen.getByRole("radio", { name: "System" })).toBeChecked()
      await expect.element(screen.getByText("Your system is dark right now.")).toBeInTheDocument()
      await expect.element(screen.getByText("dark theme")).toBeInTheDocument()

      for (const slug of DARK_THEME_SLUGS) {
        await expect.element(screen.getByRole("radio", { name: slugToLabel(slug) })).toBeInTheDocument()
      }
      await expect.element(screen.getByRole("radio", { name: "Arctic Ice" })).toBeChecked()

      await act(() => {
        getDefaultStore().set(systemColorSchemeAtom, "light")
      })
      await expect.element(screen.getByText("Your system is light right now.")).toBeInTheDocument()
      await expect.element(screen.getByText("light theme")).toBeInTheDocument()
      for (const slug of LIGHT_THEME_SLUGS) {
        await expect.element(screen.getByRole("radio", { name: slugToLabel(slug) })).toBeInTheDocument()
      }
      await expect.element(screen.getByRole("radio", { name: "Educational Warm" })).toBeChecked()

      await screen.getByText("Dark").click()
      await expect.element(screen.getByText("Always dark.")).toBeInTheDocument()
      expect(localStorage.getItem("mathviz-light-dark")).toBe(JSON.stringify("dark"))

      for (const slug of [...DARK_THEME_SLUGS.slice(1), DARK_THEME_SLUGS[0]]) {
        await screen.getByText(slugToLabel(slug)).click()
        await expect.element(screen.getByRole("radio", { name: slugToLabel(slug) })).toBeChecked()
        expect(localStorage.getItem("mathviz-dark-theme")).toBe(JSON.stringify(slug))
      }

      await screen.getByText("Light").click()
      await expect.element(screen.getByText("Always light.")).toBeInTheDocument()
      expect(localStorage.getItem("mathviz-light-dark")).toBe(JSON.stringify("light"))

      for (const slug of [...LIGHT_THEME_SLUGS.slice(1), LIGHT_THEME_SLUGS[0]]) {
        await screen.getByText(slugToLabel(slug)).click()
        await expect.element(screen.getByRole("radio", { name: slugToLabel(slug) })).toBeChecked()
        expect(localStorage.getItem("mathviz-light-theme")).toBe(JSON.stringify(slug))
      }

      expect(localStorage.getItem("mathviz-dark-theme")).toBe(JSON.stringify("arctic-ice"))
    },
  )

  it.runIf(isBrowser())(
    "opens and closes via native popover, renders theme rows in their own colours, and stays inert when closed",
    async () => {
      const { page, userEvent } = await import("vitest/browser")
      await page.viewport(1440, 900)

      const underlayClick = vi.fn()
      const screen = await render(<ThemedSettingsHost underlayClick={underlayClick} />)

      const gear = toElement(screen.getByRole("button", { name: "Settings" }))
      const menuId = gear.getAttribute("popovertarget")
      expect(menuId).toBeTruthy()
      const menu = document.getElementById(menuId!)!
      const underlay = toElement(screen.getByRole("button", { name: "Underlay action" }))

      expect(menu.matches(":popover-open")).toBe(false)
      expect(getComputedStyle(menu).display).toBe("none")
      expect(getComputedStyle(menu).pointerEvents).toBe("none")

      await expect
        .poll(() => {
          const r = underlay.getBoundingClientRect()
          return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        })
        .toBe(underlay)
      const underlayRect = underlay.getBoundingClientRect()
      const hitX = underlayRect.left + underlayRect.width / 2
      const hitY = underlayRect.top + underlayRect.height / 2
      await screen.getByRole("button", { name: "Underlay action" }).click()
      expect(underlayClick).toHaveBeenCalledTimes(1)

      await screen.getByRole("button", { name: "Settings" }).click()
      await expect.poll(() => menu.matches(":popover-open")).toBe(true)
      await Promise.allSettled(menu.getAnimations().map((animation) => animation.finished))
      await expect.poll(() => getComputedStyle(menu).pointerEvents).toBe("all")
      expect(getComputedStyle(menu).display).toBe("flex")

      await expect
        .poll(() => {
          const menuRect = menu.getBoundingClientRect()
          const gearRect = gear.getBoundingClientRect()
          return {
            width: Math.round(menuRect.width),
            height: Math.round(menuRect.height),
            rightDiff: Math.round(Math.abs(menuRect.right - gearRect.right)),
            topDiff: Math.round(Math.abs(menuRect.top - (gearRect.bottom + 8))),
          }
        })
        .toEqual({
          width: 304,
          height: 297,
          rightDiff: 0,
          topDiff: 0,
        })

      const hitWhileOpen = document.elementFromPoint(hitX, hitY)
      expect(menu.contains(hitWhileOpen)).toBe(true)

      const electricCyanRow = toElement(screen.getByText("Electric Cyan")).closest("label")!
      expect(electricCyanRow.className).toContain(appThemeClasses["electric-cyan"])
      const rowSwatch = electricCyanRow.querySelector("svg")!
      const arcticRowSwatch = toElement(screen.getByText("Arctic Ice"))
        .closest("label")!
        .querySelector("svg")!
      expect(getComputedStyle(rowSwatch).backgroundColor).not.toBe(
        getComputedStyle(arcticRowSwatch).backgroundColor,
      )

      await screen.getByText("Electric Cyan").click()
      await expect
        .poll(() => localStorage.getItem("mathviz-dark-theme"))
        .toBe(JSON.stringify("electric-cyan"))
      expect(menu.matches(":popover-open")).toBe(true)

      if (window.top !== window) {
        window.dispatchEvent(new Event("blur"))
        await expect.poll(() => menu.matches(":popover-open")).toBe(false)
        await screen.getByRole("button", { name: "Settings" }).click()
        await expect.poll(() => menu.matches(":popover-open")).toBe(true)
      }

      await userEvent.keyboard("{Escape}")
      await expect.poll(() => menu.matches(":popover-open")).toBe(false)
      await expect.poll(() => getComputedStyle(menu).display).toBe("none")
      expect(getComputedStyle(menu).pointerEvents).toBe("none")

      await screen.getByRole("button", { name: "Underlay action" }).click()
      expect(underlayClick).toHaveBeenCalledTimes(2)
    },
  )

  it.runIf(isBrowser())(
    "anchors left on landscape phone and caps height with scroll below 365 px",
    async () => {
      const { page } = await import("vitest/browser")
      await page.viewport(874, 402)

      const screen = await render(<ThemedSettingsHost mobile />)
      const gear = toElement(screen.getByRole("button", { name: "Settings" }))
      const menu = document.getElementById(gear.getAttribute("popovertarget")!)!

      await screen.getByRole("button", { name: "Settings" }).click()
      await expect.poll(() => menu.matches(":popover-open")).toBe(true)

      await expect
        .poll(() => {
          const gRect = gear.getBoundingClientRect()
          const mRect = menu.getBoundingClientRect()
          return {
            leftDiff: Math.round(Math.abs(mRect.left - gRect.left)),
            topDiff: Math.round(Math.abs(mRect.top - (gRect.bottom + 8))),
            height: Math.round(mRect.height),
          }
        })
        .toEqual({
          leftDiff: 0,
          topDiff: 0,
          height: 297,
        })
      expect(menu.scrollHeight).toBeLessThanOrEqual(menu.clientHeight + 1)

      await page.viewport(874, 380)
      await expect.poll(() => Math.round(menu.getBoundingClientRect().height)).toBe(297)
      expect(menu.scrollHeight).toBeLessThanOrEqual(menu.clientHeight + 1)

      for (const shortHeight of [360, 320, 300]) {
        await page.viewport(874, shortHeight)
        await expect.poll(() => menu.clientHeight < menu.scrollHeight).toBe(true)
        const rect = menu.getBoundingClientRect()
        expect(rect.bottom).toBeLessThanOrEqual(shortHeight - 8 + 1)
      }

      menu.scrollTop = 200
      expect(menu.scrollTop).toBeGreaterThan(0)
      const devRect = toElement(screen.getByRole("link", { name: "Developer pages" })).getBoundingClientRect()
      expect(devRect.bottom).toBeLessThanOrEqual(300 - 8 + 1)
    },
  )

  it.runIf(isBrowser())(
    "fades open and closed via opacity with allow-discrete, no scale or translate jank, and a shorter reduced-motion fade",
    async () => {
      const { page, userEvent } = await import("vitest/browser")
      await page.viewport(1440, 900)

      const screen = await render(<ThemedSettingsHost />)
      const gear = toElement(screen.getByRole("button", { name: "Settings" }))
      const menu = document.getElementById(gear.getAttribute("popovertarget")!)!

      const closedStyle = getComputedStyle(menu)
      expect(closedStyle.display).toBe("none")
      expect(closedStyle.pointerEvents).toBe("none")
      expect(closedStyle.opacity).toBe("0")
      expect(closedStyle.scale).toBe("none")
      expect(closedStyle.translate).toBe("none")
      expect(closedStyle.transitionProperty).toBe("opacity, display, overlay")
      expect(closedStyle.transitionDuration).toBe("0.15s")
      expect(closedStyle.transitionBehavior.split(",").every((v) => v.trim() === "allow-discrete")).toBe(true)

      const collectRules = (rules: CSSRuleList): CSSRule[] => {
        const out: CSSRule[] = []
        for (const rule of Array.from(rules)) {
          out.push(rule)
          if ("cssRules" in rule) {
            out.push(...collectRules((rule as CSSGroupingRule).cssRules))
          }
        }
        return out
      }
      const allRules = Array.from(document.styleSheets).flatMap((sheet) => collectRules(sheet.cssRules))
      const reduceMediaRules = allRules.filter(
        (rule): rule is CSSMediaRule =>
          rule instanceof CSSMediaRule &&
          rule.conditionText.includes("prefers-reduced-motion") &&
          rule.conditionText.includes("reduce"),
      )
      const reducedMenuRule = reduceMediaRules
        .flatMap((media) => Array.from(media.cssRules))
        .find(
          (rule): rule is CSSStyleRule =>
            rule instanceof CSSStyleRule &&
            (rule.selectorText === "&" || menu.matches(rule.selectorText)) &&
            rule.style.transitionDuration === "80ms",
        )
      expect(reducedMenuRule).toBeDefined()

      await screen.getByRole("button", { name: "Settings" }).click()
      await expect.poll(() => menu.matches(":popover-open")).toBe(true)

      const activeProps = menu
        .getAnimations()
        .map((anim) => ("transitionProperty" in anim ? (anim as CSSTransition).transitionProperty : ""))
      expect(activeProps.every((prop) => prop === "opacity")).toBe(true)

      const openStyle = getComputedStyle(menu)
      expect(openStyle.display).toBe("flex")
      expect(openStyle.pointerEvents).toBe("all")
      expect(openStyle.scale).toBe("none")
      expect(openStyle.translate).toBe("none")
      expect(openStyle.transitionDuration).toBe("0.12s")

      await Promise.allSettled(menu.getAnimations().map((anim) => anim.finished))
      const settledStyle = getComputedStyle(menu)
      expect(settledStyle.opacity).toBe("1")
      expect(settledStyle.scale).toBe("none")
      expect(settledStyle.translate).toBe("none")

      await userEvent.keyboard("{Escape}")
      await expect.poll(() => menu.matches(":popover-open")).toBe(false)
      await expect.poll(() => getComputedStyle(menu).display).toBe("none")
      expect(getComputedStyle(menu).pointerEvents).toBe("none")
    },
  )
})
