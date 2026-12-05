import style from "./PointMark.module.css"

export const PointMark = ({
  shape = "bullseye",
  parked = false,
}: {
  shape?: "bullseye" | "ring" | undefined
  parked?: boolean | undefined
}) => (
  <svg className={style.mark} width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    {parked ? (
      <circle className={style.parked} cx="9" cy="9" r="8" strokeWidth="2" />
    ) : shape === "ring" ? (
      <>
        <circle className={style.probe} cx="9" cy="9" r="7.75" strokeWidth="2.5" />
        <circle className={style.centre} cx="9" cy="9" r="2.25" />
      </>
    ) : (
      <>
        <circle className={style.ring} cx="9" cy="9" r="8" strokeWidth="2" />
        <circle className={style.core} cx="9" cy="9" r="4.5" />
      </>
    )}
  </svg>
)
