import { useId } from "react"

import { ResetIcon } from "#src/components/icons/ResetIcon.tsx"

import { useResetAll } from "../../state/useResetAll.ts"
import { TransformRow } from "./TransformRow.tsx"

import sectionStyle from "../section.module.css"
import style from "./TransformSection.module.css"

export const TransformSection = () => {
  const titleId = useId()
  const { changed, resetAll } = useResetAll()

  return (
    <section className={sectionStyle.section} aria-labelledby={titleId}>
      <div className={style.head}>
        <h2 id={titleId} className={sectionStyle.section_title}>
          Transform
        </h2>
        {changed && (
          <button
            type="button"
            className={style.reset_all}
            onClick={(e) => {
              if (e.detail > 0) {
                e.currentTarget.blur()
              }
              resetAll()
            }}
          >
            <ResetIcon />
            Reset all
          </button>
        )}
      </div>
      <div className={style.rows}>
        <TransformRow param="a" />
        <TransformRow param="k" />
        <div className={style.rule} aria-hidden="true" />
        <TransformRow param="b" />
        <TransformRow param="h" />
      </div>
    </section>
  )
}
