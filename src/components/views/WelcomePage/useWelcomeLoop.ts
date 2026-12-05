import { useEffect, useState } from "react"

import { canAnimate } from "#src/components/views/CartesianPlane/hooks/usePlotCurves"

import { loopAt, welcomeStill, type LoopState } from "./welcomeLoop"

const maxFrameMs = 50
const firstFrameMs = 1000 / 60

export const useWelcomeLoop = (): LoopState => {
  const animated = canAnimate()
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (!animated) {
      return
    }
    let id = 0
    let last: number | null = null
    const tick = (now: number) => {
      const dt = last === null ? firstFrameMs : Math.min(Math.max(0, now - last), maxFrameMs)
      last = now
      setElapsed((prev) => prev + dt)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(id)
    }
  }, [animated])

  return animated ? loopAt(elapsed) : welcomeStill
}
