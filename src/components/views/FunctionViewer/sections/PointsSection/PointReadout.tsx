import type { CSSProperties, ReactNode } from "react"

import { formatNumber } from "#src/util/format"

import { numberParts, type ReadoutSlots } from "./format"

import style from "./PointReadout.module.css"

const NO_NUMBER = "–"

export const PointReadout = ({
  x,
  y,
  slots,
  xField,
}: {
  x: number | null
  y: number | null
  slots: ReadoutSlots | null
  xField?: ReactNode | undefined
}) => {
  const empty = x === null || y === null
  const parts = empty ? null : numberParts(y)
  const relation = parts === null || parts.exact ? "=" : "≈"

  const leadChars = empty ? 1 : slots?.x
  const leadStyle = leadChars !== undefined ? ({ "--chars": leadChars } as CSSProperties) : undefined
  const ySlotStyle =
    parts !== null && parts.kind === "fixed" && slots !== null
      ? ({ "--chars": slots.y } as CSSProperties)
      : undefined

  return (
    <span className={style.readout} data-empty={empty || undefined} aria-hidden={empty || undefined}>
      <span className={style.lead} style={leadStyle}>
        <span className={`${style.math} ${style.open}`}>
          <var>f</var>(
        </span>
        <span className={style.number}>{empty ? NO_NUMBER : (xField ?? formatNumber(x))}</span>
      </span>
      <span className={`${style.math} ${style.close}`}>)</span>
      <span className={`${style.math} ${style.rel}`}>{` ${relation} `}</span>
      <span className={style.number} style={ySlotStyle}>
        {parts === null ? (
          NO_NUMBER
        ) : parts.kind === "fixed" ? (
          parts.text
        ) : (
          <>
            {parts.mantissa}×10
            <sup className={style.exponent}>{parts.exponent}</sup>
          </>
        )}
      </span>
    </span>
  )
}
