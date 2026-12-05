import cn from "classnames"
import { useAtomValue } from "jotai"
import { useId } from "react"

import { mobileAtom } from "../../state/state"
import { PRow } from "./PRow"
import { QRow } from "./QRow"

import sectionStyle from "../section.module.css"
import style from "./PointsSection.module.css"

export const PointsSection = ({ className }: { className?: string | undefined }) => {
  const titleId = useId()
  const mobile = useAtomValue(mobileAtom)

  return (
    <section className={cn(sectionStyle.section, style.points_section, className)} aria-labelledby={titleId}>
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
