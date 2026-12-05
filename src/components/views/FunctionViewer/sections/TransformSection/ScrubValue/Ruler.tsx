import cn from "classnames"
import { useRef } from "react"

import { useResizeObserver } from "#src/components/hooks/useResizeObserver.ts"

import { rulerMarks } from "./rulerMarks.ts"
import type { ScrubMode } from "./scrub.ts"

import style from "./Ruler.module.css"

export const Tape = ({
  value,
  isScale,
  mode,
  upright,
  className,
}: {
  value: number
  isScale: boolean
  mode: ScrubMode
  upright?: boolean | undefined
  className?: string | undefined
}) => {
  const tapeRef = useRef<HTMLDivElement>(null)
  const { width, height } = useResizeObserver(tapeRef)

  const length = upright ? height : width
  const depth = upright ? width : height
  const marks = rulerMarks(value, length, isScale)

  const minorPath = marks
    .filter((m) => m.kind === "minor")
    .map((m) => `M${m.x.toFixed(2)} 0V3`)
    .join("")
  const midPath = marks
    .filter((m) => m.kind === "mid")
    .map((m) => `M${m.x.toFixed(2)} 0V6`)
    .join("")
  const majorMarks = marks.filter((m) => m.kind === "major")
  const majorPath = majorMarks.map((m) => `M${m.x.toFixed(2)} 0V9`).join("")

  const mid = length / 2
  const cy = depth / 2

  return (
    <div ref={tapeRef} className={cn(style.tape, className)} data-mode={mode} aria-hidden="true">
      {width > 0 && height > 0 && (
        <svg className={style.marks} width={width} height={height}>
          <g transform={upright ? `translate(0 ${height}) rotate(-90)` : undefined}>
            {minorPath && <path className={style.tick} d={minorPath} strokeWidth={1} />}
            {midPath && <path className={style.tick} d={midPath} strokeWidth={1} />}
            {majorPath && <path className={style.tick} d={majorPath} strokeWidth={1.5} />}
            {majorMarks.map((m) =>
              upright ? (
                <text
                  key={m.x}
                  className={style.upright_label}
                  x={m.x}
                  y={13}
                  transform={`rotate(90 ${m.x} 13)`}
                >
                  {m.label}
                </text>
              ) : (
                <text key={m.x} className={style.label} x={m.x} y={depth - 3}>
                  {m.label}
                </text>
              ),
            )}
            <rect className={style.index} x={mid - 1.5} y={0} width={3} height={depth} />
            <path className={style.index} d={`M${mid - 4.3} ${depth}H${mid + 4.3}L${mid} ${depth - 5}Z`} />
            <path
              className={style.chevrons}
              d={`M11 ${cy - 5}L6 ${cy}L11 ${cy + 5}M${length - 11} ${cy - 5}L${length - 6} ${cy}L${length - 11} ${cy + 5}`}
            />
          </g>
        </svg>
      )}
    </div>
  )
}

export const Ruler = ({ value, isScale, mode }: { value: number; isScale: boolean; mode: ScrubMode }) => (
  <div className={style.ruler} aria-hidden="true">
    <Tape value={value} isScale={isScale} mode={mode} />
  </div>
)
