import cn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { useEffect, useId, useRef } from "react"

import { GearIcon } from "#src/components/icons/icons"
import {
  appThemeClasses,
  DARK_THEME_SLUGS,
  LIGHT_THEME_SLUGS,
  selectedLightDarkAtom,
  systemColorSchemeAtom,
  useAppTheme,
  type LightDarkOptionSlug,
} from "#src/state/useAppTheme"
import { slugToLabel } from "#src/util/format"
import { withViewTransition } from "#src/util/viewTransition"

import { CheckIcon, DarkIcon, LightIcon, SystemIcon } from "./icons"

import style from "./SettingsMenu.module.css"

const LIGHT_DARK_OPTIONS: readonly {
  slug: LightDarkOptionSlug
  label: string
  icon: typeof SystemIcon
}[] = [
  { slug: "system", label: "System", icon: SystemIcon },
  { slug: "dark", label: "Dark", icon: DarkIcon },
  { slug: "light", label: "Light", icon: LightIcon },
]

function ThemeSwatch() {
  return (
    <svg viewBox="0 0 30 20" width="30" height="20" aria-hidden="true" className={style.theme_swatch}>
      <path className={style.settings_swatch_curve} d="M6 4.63Q15 25.37 24 4.63" />
      <circle className={style.settings_swatch_point} cx="21" cy="10.39" r="2.25" />
    </svg>
  )
}

export function SettingsMenu({ buttonClassName }: { buttonClassName?: string | undefined }) {
  const id = useId()
  const menuId = `settings-menu-${id}`
  const menuRef = useRef<HTMLDivElement>(null)
  const [lightDark, setLightDark] = useAtom(selectedLightDarkAtom)
  const systemColorScheme = useAtomValue(systemColorSchemeAtom)
  const { themeSlug, setThemeSlug } = useAppTheme()

  const resolvedLightDark = lightDark === "system" ? systemColorScheme : lightDark
  const themes = resolvedLightDark === "dark" ? DARK_THEME_SLUGS : LIGHT_THEME_SLUGS
  const statusMessage =
    lightDark === "system" ? `Your system is ${systemColorScheme} right now.` : `Always ${lightDark}.`

  useEffect(() => {
    if (window.top === window) {
      return
    }
    const onBlur = () => {
      menuRef.current?.hidePopover?.()
    }
    window.addEventListener("blur", onBlur)
    return () => {
      window.removeEventListener("blur", onBlur)
    }
  }, [])

  return (
    <>
      <button
        className={cn(buttonClassName, style.settings_menu_button)}
        popoverTarget={menuId}
        aria-label="Settings"
      >
        <GearIcon />
      </button>
      <div className={style.settings_menu} id={menuId} popover="auto" ref={menuRef}>
        <fieldset className={style.light_dark_selector}>
          <legend className={style.light_dark_title}>Appearance</legend>
          <div className={style.light_dark_buttons}>
            {LIGHT_DARK_OPTIONS.map(({ slug, label, icon: Icon }) => (
              <label key={slug} className={style.light_dark_input}>
                <input
                  type="radio"
                  name={`lightDark-${id}`}
                  value={slug}
                  checked={lightDark === slug}
                  onChange={() => withViewTransition(() => setLightDark(slug))}
                />
                <Icon />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className={style.settings_menu_inner}>
          <div className={style.light_dark_message}>{statusMessage}</div>
          <fieldset className={style.theme_selector}>
            <legend className={style.theme_selector_title}>{`${resolvedLightDark} theme`}</legend>
            {themes.map((slug) => {
              const selected = slug === themeSlug
              return (
                <label
                  key={slug}
                  className={cn(style.theme_row, appThemeClasses[slug], selected && style.selected)}
                >
                  <ThemeSwatch />
                  <input
                    type="radio"
                    name={`themeSelect-${id}`}
                    value={slug}
                    checked={selected}
                    onChange={() => withViewTransition(() => setThemeSlug(slug))}
                  />
                  {slugToLabel(slug)}
                  {selected && (
                    <div className={style.selected_check}>
                      <CheckIcon />
                    </div>
                  )}
                </label>
              )
            })}
          </fieldset>
        </div>
        <a href="#dev" className={style.dev_link}>
          Developer pages
        </a>
      </div>
    </>
  )
}
