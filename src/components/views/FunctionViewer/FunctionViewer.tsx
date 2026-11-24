import type { ReactNode } from "react"

import { useAppTheme } from "#src/state/useAppTheme.ts"

import style from "./FunctionViewer.module.css"
import { HelpOverlay } from "./Help/HelpOverlay"
import { Plot } from "./Plot"
import { SideBar } from "./SideBar/SideBar"
import { TopBar } from "./TopBar"

const Page = ({ children }: { children: ReactNode | ReactNode[] }) => {
  const { themeSlug } = useAppTheme()
  return (
    <div className={style.page} data-theme={themeSlug}>
      {children}
    </div>
  )
}

export const FunctionViewer = () => {
  return (
    <Page>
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
    </Page>
  )
}
