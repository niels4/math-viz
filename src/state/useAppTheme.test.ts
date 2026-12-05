import { getDefaultStore } from "jotai"
import { beforeEach, describe, expect, it } from "vitest"

import { act, isBrowser, renderHook } from "#test"

import {
  appThemeClasses,
  DARK_THEME_SLUGS,
  isDarkThemeSlug,
  isLightDarkOptionSlug,
  isLightThemeSlug,
  isThemeSlug,
  LIGHT_THEME_SLUGS,
  readVarsForClass,
  selectedDarkThemeAtom,
  selectedLightDarkAtom,
  selectedLightThemeAtom,
  systemColorSchemeAtom,
  themeColorVar,
  type ThemeVars,
  useAppTheme,
} from "./useAppTheme"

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

describe("useAppTheme", () => {
  beforeEach(() => {
    resetThemeState()
  })

  it("validates appearance and theme slugs", () => {
    expect(isLightDarkOptionSlug("system")).toBe(true)
    expect(isLightDarkOptionSlug("dark")).toBe(true)
    expect(isLightDarkOptionSlug("light")).toBe(true)
    expect(isLightDarkOptionSlug("auto")).toBe(false)

    for (const slug of DARK_THEME_SLUGS) {
      expect(isDarkThemeSlug(slug)).toBe(true)
      expect(isLightThemeSlug(slug)).toBe(false)
      expect(isThemeSlug(slug)).toBe(true)
    }

    for (const slug of LIGHT_THEME_SLUGS) {
      expect(isLightThemeSlug(slug)).toBe(true)
      expect(isDarkThemeSlug(slug)).toBe(false)
      expect(isThemeSlug(slug)).toBe(true)
    }

    expect(isThemeSlug("tron-cyan")).toBe(false)
    expect(isThemeSlug(null)).toBe(false)
    expect(isThemeSlug(undefined)).toBe(false)
  })

  it("maps ThemeVars keys to CSS custom property references", () => {
    expect(themeColorVar("background")).toBe("var(--background)")
    expect(themeColorVar("foregroundMuted")).toBe("var(--foreground-muted)")
    expect(themeColorVar("chartGridMajor")).toBe("var(--chart-grid-major)")
    expect(themeColorVar("ordinal05")).toBe("var(--ordinal-05)")
    expect(themeColorVar("shadowCard")).toBe("var(--shadow-card)")
  })

  it("resolves defaults for dark and light system schemes", async () => {
    const { result } = await renderHook(() => useAppTheme())
    expect(result.current.themeSlug).toBe("arctic-ice")
    expect(result.current.themeClass).toBe(appThemeClasses["arctic-ice"])

    await act(() => {
      getDefaultStore().set(systemColorSchemeAtom, "light")
    })
    expect(result.current.themeSlug).toBe("educational-warm")
    expect(result.current.themeClass).toBe(appThemeClasses["educational-warm"])
  })

  it("persists dark and light theme picks independently", async () => {
    const { result } = await renderHook(() => useAppTheme())

    await act(() => {
      result.current.setThemeSlug("electric-cyan")
    })
    expect(result.current.themeSlug).toBe("electric-cyan")
    expect(localStorage.getItem("mathviz-dark-theme")).toBe(JSON.stringify("electric-cyan"))
    expect(localStorage.getItem("mathviz-light-theme")).toBeNull()

    await act(() => {
      result.current.setThemeSlug("sage-editorial")
    })
    expect(result.current.themeSlug).toBe("electric-cyan")
    expect(localStorage.getItem("mathviz-light-theme")).toBeNull()

    await act(() => {
      getDefaultStore().set(systemColorSchemeAtom, "light")
    })
    expect(result.current.themeSlug).toBe("educational-warm")

    await act(() => {
      result.current.setThemeSlug("sage-editorial")
    })
    expect(result.current.themeSlug).toBe("sage-editorial")
    expect(localStorage.getItem("mathviz-light-theme")).toBe(JSON.stringify("sage-editorial"))
    expect(localStorage.getItem("mathviz-dark-theme")).toBe(JSON.stringify("electric-cyan"))
  })

  it("pins appearance when set to dark or light", async () => {
    const { result } = await renderHook(() => useAppTheme())

    await act(() => {
      getDefaultStore().set(selectedLightDarkAtom, "light")
    })
    expect(result.current.themeSlug).toBe("educational-warm")

    await act(() => {
      getDefaultStore().set(systemColorSchemeAtom, "dark")
    })
    expect(result.current.themeSlug).toBe("educational-warm")

    await act(() => {
      getDefaultStore().set(selectedLightDarkAtom, "dark")
      getDefaultStore().set(systemColorSchemeAtom, "light")
    })
    expect(result.current.themeSlug).toBe("arctic-ice")
  })

  it("falls back to defaults for invalid or unparseable localStorage entries", async () => {
    localStorage.setItem("mathviz-light-dark", "not-valid-json{")
    localStorage.setItem("mathviz-dark-theme", JSON.stringify("tron-cyan"))
    localStorage.setItem("mathviz-light-theme", JSON.stringify("arctic-ice"))

    const { result } = await renderHook(() => useAppTheme())
    expect(result.current.themeSlug).toBe("arctic-ice")

    await act(() => {
      getDefaultStore().set(systemColorSchemeAtom, "light")
    })
    expect(result.current.themeSlug).toBe("educational-warm")

    await act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          storageArea: localStorage,
          key: "mathviz-light-theme",
          newValue: JSON.stringify("clean-teal"),
        }),
      )
    })
    expect(result.current.themeSlug).toBe("clean-teal")

    await act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          storageArea: localStorage,
          key: "mathviz-light-theme",
          newValue: JSON.stringify("invalid-slug"),
        }),
      )
    })
    expect(result.current.themeSlug).toBe("educational-warm")
  })

  it.runIf(isBrowser())("computes all 23 ThemeVars entries across all six themes", () => {
    const expectedKeys: (keyof ThemeVars)[] = [
      "background",
      "foreground",
      "foregroundMuted",
      "card",
      "primary",
      "chartLine",
      "chartAccent",
      "chartGrid",
      "chartGridMajor",
      "chartAxis",
      "ordinal01",
      "ordinal02",
      "ordinal03",
      "ordinal04",
      "ordinal05",
      "ordinal06",
      "ordinal07",
      "ordinal08",
      "ordinal09",
      "ordinal10",
      "ordinal11",
      "ordinal12",
      "shadowCard",
    ]

    for (const slug of DARK_THEME_SLUGS) {
      const vars = readVarsForClass(appThemeClasses[slug])
      for (const key of expectedKeys) {
        expect(vars[key], `${slug}.${key}`).not.toBe("")
      }
      expect(vars.shadowCard).toContain("rgba(0, 0, 0, 0)")
    }

    for (const slug of LIGHT_THEME_SLUGS) {
      const vars = readVarsForClass(appThemeClasses[slug])
      for (const key of expectedKeys) {
        expect(vars[key], `${slug}.${key}`).not.toBe("")
      }
      expect(vars.shadowCard).not.toContain("rgba(0, 0, 0, 0)")
    }
  })

  it.runIf(isBrowser())("keeps Arctic Ice --secondary visibly lighter than --card", () => {
    const el = document.createElement("div")
    el.className = `${appThemeClasses["arctic-ice"]} ${styleVars["style_vars"] ?? ""}`
    document.body.appendChild(el)
    try {
      const readLightness = (cssVar: string): number => {
        el.style.color = cssVar
        const color = getComputedStyle(el).color
        const parts = color.match(/[\d.]+/g)?.map(Number) ?? []
        if (color.startsWith("oklch")) {
          return parts[0] ?? 0
        }
        const [r = 0, g = 0, b = 0] = parts
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
      }
      const cardL = readLightness("var(--card)")
      const secondaryL = readLightness("var(--secondary)")
      expect(secondaryL).toBeGreaterThan(cardL + 0.08)
    } finally {
      el.remove()
    }
  })
})
