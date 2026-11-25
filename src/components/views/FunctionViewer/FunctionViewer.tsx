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
    console.log("page layout", portrait, mobile)
  }, [portrait, mobile])

  return (
    <div ref={pageRef} className={style.page}>
      <div className={style.header}>
        <TopBar />
      </div>
      <div className={style.sidebar_wrapper}>
        <div className={style.sidebar}>
          <FunctionSelector />
          <TransformSection />
          <PointsSection />
        </div>
      </div>
      <div className={style.plane_wrapper}>
        <Plot />
      </div>
      <HelpOverlay />
    </div>
  )
}
