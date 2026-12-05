import { atom, getDefaultStore, useAtom, useAtomValue, type PrimitiveAtom, type WritableAtom } from "jotai"

import styleVars from "#src/style/style_vars.module.css"
import arcticIce from "#src/style/themes/mathviz_arctic_ice.module.css"
import cleanTeal from "#src/style/themes/mathviz_clean_teal.module.css"
import educationalWarm from "#src/style/themes/mathviz_educational_warm.module.css"
import electricCyan from "#src/style/themes/mathviz_electric_cyan.module.css"
import midnightViolet from "#src/style/themes/mathviz_midnight_violet.module.css"
import sageEditorial from "#src/style/themes/mathviz_sage_editorial.module.css"

export type SystemColorScheme = "dark" | "light"
export type LightDarkOptionSlug = "system" | SystemColorScheme

export const DARK_THEME_SLUGS = ["arctic-ice", "electric-cyan", "midnight-violet"] as const
export const LIGHT_THEME_SLUGS = ["educational-warm", "clean-teal", "sage-editorial"] as const

export type DarkThemeSlug = (typeof DARK_THEME_SLUGS)[number]
export type LightThemeSlug = (typeof LIGHT_THEME_SLUGS)[number]
export type ThemeSlug = DarkThemeSlug | LightThemeSlug

export const isLightDarkOptionSlug = (slug: unknown): slug is LightDarkOptionSlug =>
  slug === "system" || slug === "dark" || slug === "light"

export const isDarkThemeSlug = (slug: unknown): slug is DarkThemeSlug =>
  typeof slug === "string" && (DARK_THEME_SLUGS as readonly string[]).includes(slug)

export const isLightThemeSlug = (slug: unknown): slug is LightThemeSlug =>
  typeof slug === "string" && (LIGHT_THEME_SLUGS as readonly string[]).includes(slug)

export const isThemeSlug = (slug: string | undefined | null): slug is ThemeSlug =>
  isDarkThemeSlug(slug) || isLightThemeSlug(slug)

function storedAtom<T>(
  key: string,
  defaultValue: T,
  validate: (value: unknown) => value is T,
): WritableAtom<T, [T], void> {
  const read = (): T => {
    if (typeof localStorage === "undefined") {
      return defaultValue
    }
    try {
      const raw = localStorage.getItem(key)
      if (raw === null) {
        return defaultValue
      }
      const parsed: unknown = JSON.parse(raw)
      return validate(parsed) ? parsed : defaultValue
    } catch {
      return defaultValue
    }
  }

  const baseAtom = atom(read())
  baseAtom.onMount = (setAtom) => {
    setAtom(read())
    if (typeof window === "undefined") {
      return
    }
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== key) {
        return
      }
      if (event.newValue === null) {
        setAtom(defaultValue)
        return
      }
      try {
        const parsed: unknown = JSON.parse(event.newValue)
        setAtom(validate(parsed) ? parsed : defaultValue)
      } catch {
        setAtom(defaultValue)
      }
    }
    window.addEventListener("storage", onStorage)
    return () => {
      window.removeEventListener("storage", onStorage)
    }
  }

  return atom(
    (get) => get(baseAtom),
    (_get, set, value: T) => {
      set(baseAtom, value)
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(key, JSON.stringify(value))
      }
    },
  )
}

const darkMediaQuery =
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null

export const systemColorSchemeAtom: PrimitiveAtom<SystemColorScheme> = atom<SystemColorScheme>(
  darkMediaQuery?.matches ? "dark" : "light",
)

if (darkMediaQuery) {
  darkMediaQuery.addEventListener("change", (event) => {
    getDefaultStore().set(systemColorSchemeAtom, event.matches ? "dark" : "light")
  })
}

export const selectedLightDarkAtom = storedAtom<LightDarkOptionSlug>(
  "mathviz-light-dark",
  "system",
  isLightDarkOptionSlug,
)

export const selectedDarkThemeAtom = storedAtom<DarkThemeSlug>(
  "mathviz-dark-theme",
  "arctic-ice",
  isDarkThemeSlug,
)

export const selectedLightThemeAtom = storedAtom<LightThemeSlug>(
  "mathviz-light-theme",
  "educational-warm",
  isLightThemeSlug,
)

export const appThemeClasses: Record<ThemeSlug, string> = {
  "arctic-ice": arcticIce["theme"] ?? "",
  "electric-cyan": electricCyan["theme"] ?? "",
  "midnight-violet": midnightViolet["theme"] ?? "",
  "educational-warm": educationalWarm["theme"] ?? "",
  "clean-teal": cleanTeal["theme"] ?? "",
  "sage-editorial": sageEditorial["theme"] ?? "",
}

export type ThemeVars = {
  background: string
  foreground: string
  foregroundMuted: string
  card: string
  primary: string
  chartLine: string
  chartAccent: string
  chartGrid: string
  chartGridMajor: string
  chartAxis: string
  ordinal01: string
  ordinal02: string
  ordinal03: string
  ordinal04: string
  ordinal05: string
  ordinal06: string
  ordinal07: string
  ordinal08: string
  ordinal09: string
  ordinal10: string
  ordinal11: string
  ordinal12: string
  shadowCard: string
}

const THEME_VAR_NAMES: Record<keyof ThemeVars, string> = {
  background: "--background",
  foreground: "--foreground",
  foregroundMuted: "--foreground-muted",
  card: "--card",
  primary: "--primary",
  chartLine: "--chart-line",
  chartAccent: "--chart-accent",
  chartGrid: "--chart-grid",
  chartGridMajor: "--chart-grid-major",
  chartAxis: "--chart-axis",
  ordinal01: "--ordinal-01",
  ordinal02: "--ordinal-02",
  ordinal03: "--ordinal-03",
  ordinal04: "--ordinal-04",
  ordinal05: "--ordinal-05",
  ordinal06: "--ordinal-06",
  ordinal07: "--ordinal-07",
  ordinal08: "--ordinal-08",
  ordinal09: "--ordinal-09",
  ordinal10: "--ordinal-10",
  ordinal11: "--ordinal-11",
  ordinal12: "--ordinal-12",
  shadowCard: "--shadow-card",
}

const COLOR_KEYS: readonly Exclude<keyof ThemeVars, "shadowCard">[] = [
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
]

export const themeColorVar = (key: keyof ThemeVars): string => `var(${THEME_VAR_NAMES[key]})`

const varsCache = new Map<string, ThemeVars>()

export function readVarsForClass(themeClass: string): ThemeVars {
  const cached = varsCache.get(themeClass)
  if (cached) {
    return cached
  }
  const vars: ThemeVars = {
    background: "",
    foreground: "",
    foregroundMuted: "",
    card: "",
    primary: "",
    chartLine: "",
    chartAccent: "",
    chartGrid: "",
    chartGridMajor: "",
    chartAxis: "",
    ordinal01: "",
    ordinal02: "",
    ordinal03: "",
    ordinal04: "",
    ordinal05: "",
    ordinal06: "",
    ordinal07: "",
    ordinal08: "",
    ordinal09: "",
    ordinal10: "",
    ordinal11: "",
    ordinal12: "",
    shadowCard: "",
  }

  if (typeof document === "undefined" || !document.body) {
    return vars
  }

  const el = document.createElement("div")
  el.className = `${themeClass} ${styleVars["style_vars"] ?? ""}`
  el.style.position = "fixed"
  el.style.visibility = "hidden"
  el.style.pointerEvents = "none"
  document.body.appendChild(el)
  try {
    const computed = getComputedStyle(el)
    for (const key of COLOR_KEYS) {
      el.style.color = ""
      el.style.color = themeColorVar(key)
      vars[key] = computed.color
    }
    el.style.boxShadow = themeColorVar("shadowCard")
    vars.shadowCard = computed.boxShadow
  } finally {
    el.remove()
  }

  varsCache.set(themeClass, vars)
  return vars
}

export function useAppTheme(): {
  themeSlug: ThemeSlug
  setThemeSlug: (slug: ThemeSlug) => void
  themeClass: string
  themeVars: ThemeVars
} {
  const lightDark = useAtomValue(selectedLightDarkAtom)
  const systemScheme = useAtomValue(systemColorSchemeAtom)
  const [darkTheme, setDarkTheme] = useAtom(selectedDarkThemeAtom)
  const [lightTheme, setLightTheme] = useAtom(selectedLightThemeAtom)

  const resolved: SystemColorScheme = lightDark === "system" ? systemScheme : lightDark
  const themeSlug: ThemeSlug = resolved === "dark" ? darkTheme : lightTheme
  const themeClass = appThemeClasses[themeSlug]
  const themeVars = readVarsForClass(themeClass)

  const setThemeSlug = (slug: ThemeSlug) => {
    if (resolved === "dark") {
      if (isDarkThemeSlug(slug)) {
        setDarkTheme(slug)
      }
    } else if (isLightThemeSlug(slug)) {
      setLightTheme(slug)
    }
  }

  return {
    themeSlug,
    setThemeSlug,
    themeClass,
    themeVars,
  }
}
