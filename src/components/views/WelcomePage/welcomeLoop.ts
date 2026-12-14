import type { Transform } from "#src/components/views/FunctionViewer/plane/transformCurves"
import {
  SCALE_PER_PX,
  scrubbed,
  SHIFT_PER_PX,
} from "#src/components/views/FunctionViewer/sections/TransformSection/ScrubValue/scrub"
import type { FunctionSlug } from "#src/components/views/FunctionViewer/state/baseFunctions"
import type { TransformParam } from "#src/components/views/FunctionViewer/state/state"

export type LoopState = Transform & { func: FunctionSlug }

type Step =
  | { kind: "hold"; frames: number }
  | { kind: "switch"; func: FunctionSlug; frames: number }
  | { kind: "drag"; param: TransformParam; to: number; frames: number }

const fps = 24

const initial: LoopState = { func: "x2", a: 1, k: 0, b: 1, h: 0 }

const steps: readonly Step[] = [
  { kind: "hold", frames: 29 },
  { kind: "drag", param: "k", to: -1.5, frames: 29 },
  { kind: "hold", frames: 10 },
  { kind: "drag", param: "h", to: 1, frames: 24 },
  { kind: "hold", frames: 14 },
  { kind: "switch", func: "sinx", frames: 26 },
  { kind: "hold", frames: 14 },
  { kind: "drag", param: "a", to: 3, frames: 34 },
  { kind: "hold", frames: 10 },
  { kind: "drag", param: "k", to: 0, frames: 29 },
  { kind: "hold", frames: 10 },
  { kind: "drag", param: "b", to: 2, frames: 29 },
  { kind: "hold", frames: 14 },
  { kind: "switch", func: "x3", frames: 26 },
  { kind: "hold", frames: 14 },
  { kind: "drag", param: "h", to: 0, frames: 24 },
  { kind: "hold", frames: 14 },
  { kind: "switch", func: "x2", frames: 26 },
  { kind: "hold", frames: 10 },
  { kind: "drag", param: "a", to: 1, frames: 29 },
  { kind: "hold", frames: 7 },
  { kind: "drag", param: "b", to: 1, frames: 29 },
]

const totalFrames = steps.reduce((sum, step) => sum + step.frames, 0)

export const loopMs = (totalFrames * 1000) / fps

export const welcomeStill: LoopState = { func: "sinx", a: 3, k: 0, b: 1.48, h: 1 }

const bezier = (t: number, p1: number, p2: number): number => {
  const u = 1 - t
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t
}

const easeDrag = (x: number): number => {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (bezier(mid, 0.4, 0.2) < x) {
      lo = mid
    } else {
      hi = mid
    }
  }
  return bezier((lo + hi) / 2, 0, 1)
}

const dragAt = (from: number, to: number, param: TransformParam, progress: number): number => {
  if (progress >= 1) {
    return to
  }
  const isScale = param === "a" || param === "b"
  const travel = isScale ? Math.log(to / from) / Math.log(1 + SCALE_PER_PX) : (to - from) / SHIFT_PER_PX
  return scrubbed(from, easeDrag(progress) * travel, isScale, "coarse")
}

export const loopAt = (ms: number): LoopState => {
  const wrapped = ((ms % loopMs) + loopMs) % loopMs
  let frame = (wrapped * fps) / 1000
  const state: LoopState = { ...initial }
  for (const step of steps) {
    if (frame < step.frames) {
      if (step.kind === "switch") {
        state.func = step.func
      } else if (step.kind === "drag") {
        state[step.param] = dragAt(state[step.param], step.to, step.param, frame / step.frames)
      }
      return state
    }
    if (step.kind === "switch") {
      state.func = step.func
    } else if (step.kind === "drag") {
      state[step.param] = step.to
    }
    frame -= step.frames
  }
  return state
}
