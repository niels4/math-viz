import type { ReactNode } from "react"

import { useQueryParam } from "#src/components/router/queryParamAtom"

import { centerParam, scaleParam } from "./queryParams"

import style from "./CartesianPlane.module.css"

export const HtmlOverlay = ({ children }: { children?: ReactNode }) => {
  const [center, setCenter] = useQueryParam(centerParam)
  const [scale, setScale] = useQueryParam(scaleParam)

  const isMoved =
    !centerParam.equals(center, centerParam.defaultValue) ||
    !scaleParam.equals(scale, scaleParam.defaultValue)

  const resetView = () => {
    setCenter(centerParam.defaultValue, { flush: true })
    setScale(scaleParam.defaultValue, { flush: true })
  }

  return (
    <div className={style.html_overlay}>
      {children}
      {isMoved && (
        <button
          type="button"
          className={style.return_to_center}
          aria-label="Reset view to origin"
          onClick={resetView}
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
