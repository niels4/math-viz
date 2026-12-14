import type { ReactNode } from "react"

import style from "./CartesianPlane.module.css"

export const HtmlOverlay = ({
  isMoved,
  onReset,
  children,
}: {
  isMoved: boolean
  onReset: () => void
  children?: ReactNode
}) => {
  return (
    <div className={style.html_overlay}>
      {children}
      {isMoved && (
        <button
          type="button"
          className={style.return_to_center}
          aria-label="Reset view to origin"
          onClick={onReset}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="6.5" />
            <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
            <path d="M12 2.5V5.5M12 18.5V21.5M2.5 12H5.5M18.5 12H21.5" />
          </svg>
          <span className={style.tip} aria-hidden="true">
            Reset view to origin
          </span>
        </button>
      )}
    </div>
  )
}
