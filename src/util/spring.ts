export const SPRING_DURATION_MS = 1000

const springSettleMs = 702
const stiffness = 170
const damping = 26
const decay = damping / 2
const ringing = Math.sqrt(stiffness - decay ** 2)

export const springAt = (ms: number): number => {
  const t = ((ms / SPRING_DURATION_MS) * springSettleMs) / 1000
  return 1 - Math.exp(-decay * t) * (Math.cos(ringing * t) + (decay / ringing) * Math.sin(ringing * t))
}
