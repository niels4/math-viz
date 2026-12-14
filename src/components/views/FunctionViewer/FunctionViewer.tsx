import cn from "classnames"
import { useAtomValue } from "jotai"

import { Plot } from "./plane/Plot"
import { FunctionSelector } from "./sections/FunctionSelector/FunctionSelector"
import { PointsSection } from "./sections/PointsSection/PointsSection"
import { TransformSection } from "./sections/TransformSection/TransformSection"
import { FunctionViewerParamsProvider } from "./state/FunctionViewerParamsProvider"
import type { FunctionViewerParams, InitialFunctionViewerValues } from "./state/paramsContext"
import { mobileAtom, portraitAtom } from "./state/state"
import { TopBar } from "./TopBar"

import style from "./FunctionViewer.module.css"

export const FunctionViewer = ({
  params,
  initial,
}: {
  params?: FunctionViewerParams | undefined
  initial?: InitialFunctionViewerValues | undefined
}) => {
  const mobile = useAtomValue(mobileAtom)
  const portrait = useAtomValue(portraitAtom)

  return (
    <FunctionViewerParamsProvider params={params} initial={initial}>
      <div className={cn(style.page, { mobile, portrait })} data-testid="function-viewer-view">
        <div className={style.header}>
          <TopBar />
        </div>
        <div className={style.sidebar}>
          <div className={style.function_selector}>
            <FunctionSelector />
          </div>
          <div className={style.transform_section}>
            <TransformSection />
          </div>
          <PointsSection className={style.points_section} />
        </div>
        <div className={style.plane_wrapper}>
          <Plot />
        </div>
      </div>
    </FunctionViewerParamsProvider>
  )
}
