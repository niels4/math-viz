import { atom, type Atom, type PrimitiveAtom } from "jotai"

import type { VisibleRange } from "#src/components/views/CartesianPlane/state"

import type { FunctionSlug } from "./baseFunctions"

export type TransformParam = "a" | "b" | "h" | "k"
export type ScrubMode = "coarse" | "snap"

export const DEFAULT_FUNC: FunctionSlug = "sinx"
export const DEFAULT_TRANSFORMS: Record<TransformParam, number> = { a: 1, b: 1, h: 0, k: 0 }
export const DEFAULT_P = 2

export const visibleRangeAtom = atom<VisibleRange | null>(null)

const windowSize = () => ({ width: window.innerWidth, height: window.innerHeight })

const windowSizeAtom = atom(windowSize())
windowSizeAtom.onMount = (set) => {
  const update = () => set(windowSize())
  update()
  window.addEventListener("resize", update)
  return () => window.removeEventListener("resize", update)
}

export const portraitAtom = atom((get) => {
  const { width, height } = get(windowSizeAtom)
  return height >= width
})

export const mobileAtom = atom((get) => {
  const { width, height } = get(windowSizeAtom)
  return get(portraitAtom) ? width <= 700 : height < 600
})

export const pDraggingAtom = atom(false)

export const qXAtom = atom<number | null>(null)

export const jumpsAtom = atom<{ param: TransformParam; from: number; to: number }[]>([])

type Touch = "hover" | "focus"

const touchAtom = atom<Record<Touch, readonly TransformParam[]> & { lead: Touch }>({
  hover: [],
  focus: [],
  lead: "hover",
})

const sameParams = (x: readonly TransformParam[], y: readonly TransformParam[]) =>
  x.length === y.length && x.every((param, i) => param === y[i])

const touch = (by: Touch) =>
  atom(null, (get, set, params: readonly TransformParam[], on: boolean) => {
    const touched = get(touchAtom)
    if (on) {
      set(touchAtom, { ...touched, [by]: params, lead: by })
    } else if (sameParams(touched[by], params)) {
      set(touchAtom, { ...touched, [by]: [] })
    }
  })

export const hoverAtom = touch("hover")
export const focusAtom = touch("focus")

export const scrubModeAtoms: Record<TransformParam, PrimitiveAtom<ScrubMode | null>> = {
  a: atom<ScrubMode | null>(null),
  b: atom<ScrubMode | null>(null),
  h: atom<ScrubMode | null>(null),
  k: atom<ScrubMode | null>(null),
}

const params = ["a", "b", "h", "k"] as const

export const transformDragAtom = atom((get) => params.some((param) => get(scrubModeAtoms[param]) !== null))

export const litAtom = atom((get): readonly TransformParam[] => {
  const scrubbed = params.filter((param) => get(scrubModeAtoms[param]) !== null)
  if (scrubbed.length > 0) {
    return scrubbed
  }
  const { hover, focus, lead } = get(touchAtom)
  const [first, second] = lead === "hover" ? [hover, focus] : [focus, hover]
  return first.length > 0 ? first : second
})

const highlightOf = (param: TransformParam): Atom<boolean> => atom((get) => get(litAtom).includes(param))

export const highlightAtoms: Record<TransformParam, Atom<boolean>> = {
  a: highlightOf("a"),
  b: highlightOf("b"),
  h: highlightOf("h"),
  k: highlightOf("k"),
}
