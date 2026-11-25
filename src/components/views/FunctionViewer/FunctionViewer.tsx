import { useEffect, useRef } from "react"

import { useResizeObserver } from "#src/components/hooks/useResizeObserver.ts"
import { useAppTheme } from "#src/state/useAppTheme.ts"

import style from "./FunctionViewer.module.css"
import { HelpOverlay } from "./Help/HelpOverlay"
import { Plot } from "./Plot"
import { SideBar } from "./SideBar/SideBar"
import { TopBar } from "./TopBar"

export const FunctionViewer = () => {
  const { themeSlug } = useAppTheme()
  const pageRef = useRef<HTMLDivElement | null>(null)
  const { portrait, width, height } = useResizeObserver(pageRef)
  const mobile = (portrait && width <= 700) || (!portrait && height < 600)

  useEffect(() => {
    console.log("page layout", portrait, mobile)
  }, [portrait, mobile])

  return (
    <div ref={pageRef} className={style.page} data-theme={themeSlug}>
      <div className={style.header}>
        <TopBar />
      </div>
      <div className={style.sidebar_wrapper}>
        <SideBar />
      </div>
      <div className={style.plane_wrapper}>
        <Plot />
      </div>
      <HelpOverlay />
    </div>
  )
}
