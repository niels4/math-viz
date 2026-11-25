import { FunctionSelector } from "./FunctionSelector/FunctionSelector"
import { PointsSection } from "./PointsSection/PointsSection"
import style from "./SideBar.module.css"
import { TransformSection } from "./TransformSection/TransformSection"

export const SideBar = () => (
  <div className={style.sidebar}>
    <FunctionSelector />
    <TransformSection />
    <PointsSection />
  </div>
)
