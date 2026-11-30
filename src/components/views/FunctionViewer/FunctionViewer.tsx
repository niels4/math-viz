import cn from "classnames"
import { useAtomValue } from "jotai"

import style from "./FunctionViewer.module.css"
import { HelpOverlay } from "./Help/HelpOverlay"
import { Plot } from "./plane/Plot"
import { FunctionSelector } from "./sections/FunctionSelector/FunctionSelector"
import { PointsSection } from "./sections/PointsSection/PointsSection"
import { TransformSection } from "./sections/TransformSection/TransformSection"
import { mobileAtom, portraitAtom } from "./state/state"
import { TopBar } from "./TopBar"

export const FunctionViewer = () => {
  const mobile = useAtomValue(mobileAtom)
  const portrait = useAtomValue(portraitAtom)

  return (
    <div className={cn(style.page, { mobile, portrait })}>
      <div className={style.header}>
        <TopBar />
      </div>
      <div className={style.function_section}>
        <FunctionSelector />
      </div>
      <div className={style.transform_section}>
        <TransformSection />
      </div>
      <div className={style.points_section}>
        <PointsSection />
      </div>
      <div className={style.plane_wrapper}>
        <Plot />
      </div>
      <HelpOverlay />
    </div>
  )
}
