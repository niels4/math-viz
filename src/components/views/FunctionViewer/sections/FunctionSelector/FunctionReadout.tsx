import { useAtomValue, useSetAtom } from "jotai"
import { useRef, type ReactNode } from "react"

import { useFitWidth } from "#src/components/hooks/useFitWidth.ts"
import { useParam } from "#src/components/router/queryParamAtom.ts"
import { formatNumber, MINUS } from "#src/util/format.ts"

import type { FunctionSlug } from "../../state/baseFunctions"
import { useFunctionViewerParams } from "../../state/paramsContext"
import { highlightAtoms, hoverAtom, type TransformParam } from "../../state/state"

import style from "./FunctionReadout.module.css"

const signedTerm = (v: number, flipSign: boolean): string => {
  const positive = flipSign ? v < 0 : v >= 0
  return `${positive ? "+" : MINUS} ${formatNumber(Math.abs(v))}`
}

const Term = ({ param, children }: { param: TransformParam; children: ReactNode }) => {
  const lit = useAtomValue(highlightAtoms[param])
  const hover = useSetAtom(hoverAtom)
  return (
    <span
      className={style.term}
      data-param={param}
      data-lit={lit ? "" : undefined}
      onPointerEnter={() => hover([param], true)}
      onPointerLeave={() => hover([param], false)}
    >
      {children}
    </span>
  )
}

type EquationProps = {
  func: FunctionSlug
  aTerm: ReactNode | null
  bTerm: ReactNode | null
  hTerm: ReactNode | null
  kTerm: ReactNode | null
  prefix?: ReactNode
}

const Equation = ({ func, aTerm, bTerm, hTerm, kTerm, prefix }: EquationProps) => {
  const bare = hTerm === null && bTerm === null
  const stacked = bTerm !== null
  const shifted =
    hTerm === null ? (
      <var>x</var>
    ) : (
      <>
        <var>x</var> {hTerm}
      </>
    )
  const numerator =
    hTerm === null ? (
      shifted
    ) : (
      <>
        <span className={style.hidden}>(</span>
        {shifted}
        <span className={style.hidden}>)</span>
      </>
    )
  const inner = stacked ? (
    <span className={style.frac}>
      <span>{numerator}</span>
      <span className={style.bar} />
      <span>
        <span className={style.hidden}>/</span>
        {bTerm}
      </span>
    </span>
  ) : (
    shifted
  )
  const wrapped = (
    <>
      {stacked ? <span className={style.paren_big}>(</span> : "("}
      {inner}
      {stacked ? <span className={style.paren_big}>)</span> : ")"}
    </>
  )

  let body: ReactNode
  if (func === "sinx") {
    body = <>sin{wrapped}</>
  } else if (func === "x1") {
    body = aTerm !== null && !bare ? wrapped : inner
  } else {
    const exp = func === "x2" ? "2" : "3"
    const supText = func === "x2" ? "²" : "³"
    body = (
      <>
        {bare ? <var>x</var> : wrapped}
        <sup className={style.sup} aria-hidden="true">
          {exp}
        </sup>
        <span className={style.hidden}>{supText}</span>
      </>
    )
  }

  return (
    <>
      {prefix}
      <var>f</var>(<var>x</var>) = {aTerm}
      {aTerm !== null && func === "sinx" ? " " : null}
      {body}
      {kTerm !== null ? <> {kTerm}</> : null}
    </>
  )
}

export const FunctionReadout = () => {
  const params = useFunctionViewerParams()
  const [func] = useParam(params.func)
  const [a] = useParam(params.a)
  const [b] = useParam(params.b)
  const [h] = useParam(params.h)
  const [k] = useParam(params.k)

  const containerRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLSpanElement>(null)
  useFitWidth(containerRef, lineRef)

  return (
    <>
      <div className={style.readout} ref={containerRef} data-testid="function-readout">
        <span className={style.line} ref={lineRef}>
          <Equation
            func={func}
            aTerm={a !== 1 ? <Term param="a">{formatNumber(a)}</Term> : null}
            bTerm={b !== 1 ? <Term param="b">{formatNumber(b)}</Term> : null}
            hTerm={h !== 0 ? <Term param="h">{signedTerm(h, true)}</Term> : null}
            kTerm={k !== 0 ? <Term param="k">{signedTerm(k, false)}</Term> : null}
          />
        </span>
      </div>
      <p className={style.form} data-testid="function-form">
        <Equation
          func={func}
          prefix={<span className={style.hidden}>Form: </span>}
          aTerm={
            <Term param="a">
              <var>a</var>
            </Term>
          }
          bTerm={
            <Term param="b">
              <var>b</var>
            </Term>
          }
          hTerm={
            <>
              <span className={style.minus}>{MINUS}</span>{" "}
              <Term param="h">
                <var>h</var>
              </Term>
            </>
          }
          kTerm={
            <Term param="k">
              + <var>k</var>
            </Term>
          }
        />
      </p>
    </>
  )
}
