import cn from "classnames"
import { useEffect, useRef } from "react"

import { useResizeObserver } from "#src/components/hooks/useResizeObserver.ts"

import style from "./FunctionViewer.module.css"
import { HelpOverlay } from "./Help/HelpOverlay"
import { Plot } from "./Plot"
import { FunctionSelector } from "./sections/FunctionSelector/FunctionSelector"
import { PointsSection } from "./sections/PointsSection/PointsSection"
import { TransformSection } from "./sections/TransformSection/TransformSection"
import { TopBar } from "./TopBar"

export const FunctionViewer = () => {
  const pageRef = useRef<HTMLDivElement | null>(null)
  const { portrait, width, height } = useResizeObserver(pageRef)
  const mobile = (portrait && width <= 700) || (!portrait && height < 600)

  useEffect(() => {
    console.log("page layout. portrait:", portrait, "mobile", mobile, "width:", width, "height", height)
  }, [portrait, mobile, width, height])

  return (
    <div ref={pageRef} className={cn(style.page, { [style.mobile]: mobile, [style.portrait]: portrait })}>
      <div className={style.header}>
        <TopBar {...{ mobile, portrait }} />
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
