import cn from "classnames"
import { useLayoutEffect, useRef, useState } from "react"

import type { ScrubMode } from "./scrub.ts"

import style from "./Ruler.module.css"
import { rulerMarks } from "./rulerMarks.ts"

const TICK_LENGTH = { minor: 3, mid: 6, major: 9 }
const LABEL_BASELINE = 25
const UPRIGHT_LABEL_INSET = 13
const INDEX = { width: 3, pointerWidth: 8.6, pointerHeight: 5 }
const CHEVRON = { inset: 6, width: 5, height: 10 }

const tickPath = (xs: number[], length: number) => xs.map((x) => `M${x.toFixed(2)} 0V${length}`).join("")

const chevronPath = (x: number, y: number, dir: 1 | -1) => {
  const open = x + dir * CHEVRON.width
  return `M${open} ${y - CHEVRON.height / 2}L${x} ${y}L${open} ${y + CHEVRON.height / 2}`
}

type TapeProps = { value: number; isScale: boolean; mode: ScrubMode }

export const Ruler = (props: TapeProps) => (
  <div className={style.ruler} aria-hidden="true">
    <Tape {...props} />
  </div>
)

export const Tape = ({
  value,
  isScale,
  mode,
  upright = false,
  className,
}: TapeProps & { upright?: boolean; className?: string }) => {
  const tapeRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  useLayoutEffect(() => {
    const tape = tapeRef.current
    if (tape !== null) {
      setSize({ width: tape.clientWidth, height: tape.clientHeight })
    }
  }, [])

  return (
    <div ref={tapeRef} className={cn(style.tape, className)} data-mode={mode} aria-hidden="true">
      {size !== null && (
        <svg className={style.marks} width={size.width} height={size.height}>
          <g transform={upright ? `translate(0 ${size.height}) rotate(-90)` : undefined}>
            <Marks
              value={value}
              isScale={isScale}
              upright={upright}
              length={upright ? size.height : size.width}
              thickness={upright ? size.width : size.height}
            />
          </g>
        </svg>
      )}
    </div>
  )
}

const Marks = ({
  value,
  isScale,
  upright,
  length,
  thickness,
}: {
  value: number
  isScale: boolean
  upright: boolean
  length: number
  thickness: number
}) => {
  const marks = rulerMarks(value, length, isScale)
  const c = length / 2
  const halfPointer = INDEX.pointerWidth / 2
  return (
    <>
      <path className={style.tick} d={tickPath(marks.minor, TICK_LENGTH.minor)} strokeWidth={1} />
      <path className={style.tick} d={tickPath(marks.mid, TICK_LENGTH.mid)} strokeWidth={1} />
      <path className={style.tick} d={tickPath(marks.major, TICK_LENGTH.major)} strokeWidth={1.5} />
      {marks.labels.map(({ x, text }) =>
        upright ? (
          <text
            key={text}
            className={style.upright_label}
            x={x}
            y={UPRIGHT_LABEL_INSET}
            transform={`rotate(90 ${x} ${UPRIGHT_LABEL_INSET})`}
          >
            {text}
          </text>
        ) : (
          <text key={text} className={style.label} x={x} y={LABEL_BASELINE}>
            {text}
          </text>
        ),
      )}
      <rect className={style.index} x={c - INDEX.width / 2} y={0} width={INDEX.width} height={thickness} />
      <path
        className={style.index}
        d={`M${c - halfPointer} ${thickness}H${c + halfPointer}L${c} ${thickness - INDEX.pointerHeight}Z`}
      />
      <path
        className={style.chevrons}
        d={
          chevronPath(CHEVRON.inset, thickness / 2, 1) +
          chevronPath(length - CHEVRON.inset, thickness / 2, -1)
        }
      />
    </>
  )
}
