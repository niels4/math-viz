import { useAtom } from "jotai"
import { useEffect, useState } from "react"

import { canAnimate } from "#src/components/views/CartesianPlane/hooks/usePlotCurves"

import { jumpsAtom, type TransformParam } from "../state/state"
import type { Transform } from "./transformCurves"

const durationMs = 1000
const springSettleMs = 702
const firstFrameMs = 1000 / 60
const stiffness = 170
const damping = 26
const decay = damping / 2
const ringing = Math.sqrt(stiffness - decay ** 2)

const PARAMS: readonly TransformParam[] = ["a", "b", "h", "k"]

const springAt = (ms: number): number => {
  const t = ((ms / durationMs) * springSettleMs) / 1000
  return 1 - Math.exp(-decay * t) * (Math.cos(ringing * t) + (decay / ringing) * Math.sin(ringing * t))
}

type JumpEntry = { from: number; to: number }

type Jump = { param: TransformParam; from: number; to: number }

type Spring = {
  entries: Partial<Record<TransformParam, JumpEntry>>
  elapsed: number
}

type SpringState = {
  spring: Spring | null
  handled: readonly Jump[]
}

const buildSpring = (prev: Spring | null, jumps: readonly Jump[], target: Transform): Spring => {
  const progress = prev === null ? 0 : springAt(prev.elapsed)
  const entries: Partial<Record<TransformParam, JumpEntry>> = {}

  if (prev !== null) {
    for (const param of PARAMS) {
      const entry = prev.entries[param]
      if (entry !== undefined && target[param] === entry.to) {
        entries[param] = {
          from: entry.from + (entry.to - entry.from) * progress,
          to: entry.to,
        }
      }
    }
  }

  for (const jump of jumps) {
    const prevEntry = prev?.entries[jump.param]
    const from =
      prev !== null && prevEntry !== undefined && prevEntry.to === jump.from
        ? prevEntry.from + (prevEntry.to - prevEntry.from) * progress
        : jump.from
    entries[jump.param] = { from, to: jump.to }
  }

  return { entries, elapsed: 0 }
}

const resolveShown = (spring: Spring | null, target: Transform): Transform => {
  if (spring === null) {
    return target
  }
  const progress = springAt(spring.elapsed)
  const next = { ...target }
  for (const param of PARAMS) {
    const entry = spring.entries[param]
    if (entry !== undefined && target[param] === entry.to) {
      next[param] = entry.from + (entry.to - entry.from) * progress
    }
  }
  return next
}

export const useShownTransform = (target: Transform): Transform => {
  const [jumps, setJumps] = useAtom(jumpsAtom)
  const [state, setState] = useState<SpringState>(() => ({ spring: null, handled: jumps }))

  if (jumps.length > 0 && jumps !== state.handled) {
    setState({
      spring: canAnimate() ? buildSpring(state.spring, jumps, target) : null,
      handled: jumps,
    })
  }

  const animating = state.spring !== null

  useEffect(() => {
    if (jumps.length > 0) {
      setJumps([])
    }
  }, [jumps, setJumps])

  useEffect(() => {
    if (!animating) {
      return
    }
    let id = 0
    let last: number | null = null
    const tick = (now: number) => {
      const dt = last === null ? firstFrameMs : Math.max(0, now - last)
      last = now
      setState((prev) => {
        if (prev.spring === null) {
          return prev
        }
        const elapsed = prev.spring.elapsed + dt
        return {
          ...prev,
          spring: elapsed >= durationMs ? null : { ...prev.spring, elapsed },
        }
      })
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [animating])

  return resolveShown(state.spring, target)
}
