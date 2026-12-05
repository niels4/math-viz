import cn from "classnames"
import { useAtomValue, useSetAtom } from "jotai"
import { useEffect, useId, useMemo, type CSSProperties } from "react"

import { ResetIcon } from "#src/components/icons/ResetIcon.tsx"
import { useQueryParam } from "#src/components/router/queryParamAtom.ts"

import { transformParams } from "../../state/queryParams.ts"
import { focusAtom, highlightAtoms, hoverAtom, jumpsAtom, type TransformParam } from "../../state/state.ts"
import { useReset } from "../../state/useReset.ts"
import { FlipIcon } from "./FlipIcon.tsx"
import { ScrubValue } from "./ScrubValue/ScrubValue.tsx"

import style from "./TransformRow.module.css"

const LABELS: Record<TransformParam, string> = {
  a: "y scale",
  k: "y shift",
  b: "x scale",
  h: "x shift",
}

export const TransformRow = ({ param }: { param: TransformParam }) => {
  const reactId = useId().replaceAll(":", "_")
  const id = `scrub_${param}_${reactId}`
  const label = LABELS[param]
  const isScale = param === "a" || param === "b"

  const [value, setValue] = useQueryParam(transformParams[param])
  const { changed, defaultValue, jump, reset } = useReset(param)
  const lit = useAtomValue(highlightAtoms[param])
  const setHover = useSetAtom(hoverAtom)
  const setFocus = useSetAtom(focusAtom)
  const setJumps = useSetAtom(jumpsAtom)

  const params = useMemo(() => [param] as const, [param])

  useEffect(
    () => () => {
      setHover(params, false)
      setFocus(params, false)
    },
    [params, setHover, setFocus],
  )

  return (
    <div
      className={cn(style.row, style.ink)}
      style={{ anchorName: `--${id}` } as CSSProperties}
      data-param={param}
      data-lit={lit ? "" : undefined}
      onPointerEnter={() => setHover(params, true)}
      onPointerLeave={() => setHover(params, false)}
      onFocus={() => setFocus(params, true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setFocus(params, false)
        }
      }}
    >
      <span className={style.chip} aria-hidden="true">
        {param}
      </span>
      <label className={style.name} htmlFor={id}>
        {label}
      </label>
      {isScale && (
        <button
          type="button"
          className={style.flip}
          aria-label={param === "a" ? "Flip upside down" : "Mirror left to right"}
          aria-pressed={value < 0}
          onClick={(e) => {
            if (e.detail > 0) {
              e.currentTarget.blur()
            }
            setJumps([{ param, from: value, to: -value }])
            setValue(-value, { flush: true })
          }}
        >
          <FlipIcon axis={param === "a" ? "vertical" : "horizontal"} />
        </button>
      )}
      <span className={style.reset_slot}>
        {changed && (
          <button
            type="button"
            className={style.reset}
            tabIndex={-1}
            aria-label={`Reset ${label} to ${defaultValue}`}
            onClick={(e) => {
              e.currentTarget.blur()
              setJumps([jump])
              reset()
            }}
          >
            <ResetIcon />
          </button>
        )}
      </span>
      <ScrubValue id={id} param={param} />
    </div>
  )
}
