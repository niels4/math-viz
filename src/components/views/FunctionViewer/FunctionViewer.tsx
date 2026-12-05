import cn from "classnames"
import { useAtomValue } from "jotai"

import { Plot } from "./plane/Plot"
import { FunctionSelector } from "./sections/FunctionSelector/FunctionSelector"
import { PointsSection } from "./sections/PointsSection/PointsSection"
import { TransformSection } from "./sections/TransformSection/TransformSection"
import { mobileAtom, portraitAtom } from "./state/state"
import { TopBar } from "./TopBar"

import style from "./FunctionViewer.module.css"

export const FunctionViewer = () => {
  const mobile = useAtomValue(mobileAtom)
  const portrait = useAtomValue(portraitAtom)

  return (
    <div className={cn(style.page, { mobile, portrait })} data-testid="function-viewer-view">
      <header className={style.header}>
        <TopBar />
      </header>
      <aside className={style.sidebar}>
        <div className={style.function_selector}>
          <FunctionSelector />
        </div>
        <div className={style.transform_section}>
          <TransformSection />
        </div>
        <PointsSection className={style.points_section} />
      </aside>
      <main className={style.plane_wrapper}>
        <Plot />
      </main>
    </div>
  )
}
