import { useId } from "react"

import { ResetIcon } from "#src/components/icons/ResetIcon.tsx"

import { useResetAll } from "../../state/useResetAll.ts"
import sectionStyle from "../section.module.css"
import { TransformRow } from "./TransformRow.tsx"
import style from "./TransformSection.module.css"

export const TransformSection = () => {
  const titleId = useId()
  const { changed, resetAll } = useResetAll()

  return (
    <section aria-labelledby={titleId} className={sectionStyle.section}>
      <div className={style.head}>
        <h2 id={titleId} className={sectionStyle.section_title}>
          Transform
        </h2>
        {changed && (
          <button type="button" className={style.reset_all} onClick={resetAll}>
            <ResetIcon />
            Reset all
          </button>
        )}
      </div>
      <div className={style.rows}>
        <TransformRow name="y scale" param="a" />
        <TransformRow name="y shift" param="k" />
        <div className={style.rule} aria-hidden="true" />
        <TransformRow name="x scale" param="b" />
        <TransformRow name="x shift" param="h" />
      </div>
    </section>
  )
}
