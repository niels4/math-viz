import cn from "classnames"
import type { ReactNode } from "react"

import { useQueryParam } from "#src/components/router/queryParamAtom.ts"

import { funcParam, type FunctionSlug } from "../../state/queryParams"
import { FunctionReadout } from "./FunctionReadout"

import sectionStyle from "../section.module.css"
import style from "./FunctionSelector.module.css"

const OPTIONS: readonly { slug: FunctionSlug; label: ReactNode }[] = [
  { slug: "x1", label: <var>x</var> },
  {
    slug: "x2",
    label: (
      <>
        <var>x</var>²
      </>
    ),
  },
  {
    slug: "x3",
    label: (
      <>
        <var>x</var>³
      </>
    ),
  },
  {
    slug: "sinx",
    label: (
      <>
        sin <var>x</var>
      </>
    ),
  },
]

export const FunctionSelector = () => {
  const [func, setFunc] = useQueryParam(funcParam)

  return (
    <div className={cn(sectionStyle.section, style.function_selector_wrapper)}>
      <legend className={cn(sectionStyle.section_title, style.function_title)}>Function</legend>
      <FunctionReadout />
      <fieldset className={style.function_selector}>
        <div className={style.function_buttons}>
          {OPTIONS.map(({ slug, label }) => (
            <label key={slug} className={style.function_input}>
              <input
                type="radio"
                name="func"
                value={slug}
                checked={func === slug}
                onChange={() => setFunc(slug, { flush: true })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
