import cn from "classnames"
import { useAtomValue } from "jotai"
import { useId } from "react"

import { mobileAtom } from "../../state/state"
import sectionStyle from "../section.module.css"
import style from "./PointsSection.module.css"
import { PRow } from "./PRow"
import { QRow } from "./QRow"

export const PointsSection = () => {
  const titleId = useId()
  const mobile = useAtomValue(mobileAtom)

  return (
    <section aria-labelledby={titleId} className={cn(sectionStyle.section, style.points_section)}>
      <h2 id={titleId} className={cn(sectionStyle.section_title, style.points_title)}>
        Points
      </h2>
      <div className={style.points}>
        <PRow />
        {!mobile && <QRow />}
      </div>
    </section>
  )
}
