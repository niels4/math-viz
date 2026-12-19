export type ScrubKind = "additive" | "multiplicative"

export type ScrubDelta = {
  value: number
  dxPx: number
  kind: ScrubKind

  step: number
  fineScale: number

  quantum: number
  fine: boolean
  snap: boolean
}

export const scrubDelta = ({
  value,
  dxPx,
  kind,
  step,
  fineScale,
  quantum,
  fine,
  snap,
}: ScrubDelta): number => {
  const rate = fine && !snap ? step * fineScale : step
  if (kind === "multiplicative" && value !== 0) {
    const scaled = value * (1 + rate) ** dxPx

    const next = Math.sign(value) * Math.abs(scaled)
    return snap ? Math.round(next) : Number(next.toPrecision(6))
  }

  const next = value + dxPx * rate
  const q = snap ? 1 : quantum
  return Math.round(next / q) * q
}

export const wheelDxPx = (deltaY: number, deltaMode: number, notchPx = 15): number => {
  const delta = deltaMode === 1 ? deltaY * 16 : deltaY
  return (-delta / 100) * notchPx
}
