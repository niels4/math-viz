import { createContext, useContext } from "react"

import { localParam, useParam, type ParamDef } from "#src/components/router/queryParamAtom"
import { defaultCenter, defaultScale } from "#src/components/views/CartesianPlane/constants"

import type { FunctionSlug } from "./baseFunctions"
import { DEFAULT_FUNC, DEFAULT_P, DEFAULT_TRANSFORMS, type TransformParam } from "./state"

export type FunctionViewerParams = {
  func: ParamDef<FunctionSlug>
  a: ParamDef<number>
  b: ParamDef<number>
  h: ParamDef<number>
  k: ParamDef<number>
  p: ParamDef<number>
  center: ParamDef<[number, number]>
  scale: ParamDef<number>
}

export type InitialFunctionViewerValues = Partial<{
  func: FunctionSlug
  a: number
  b: number
  h: number
  k: number
  p: number
  center: [number, number]
  scale: number
}>

export const createLocalFunctionViewerParams = (
  initial?: InitialFunctionViewerValues,
  onFlush?: Partial<Record<keyof FunctionViewerParams, () => void>>,
): FunctionViewerParams => ({
  func: localParam(DEFAULT_FUNC, { initialValue: initial?.func, onFlush: onFlush?.func }),
  a: localParam(DEFAULT_TRANSFORMS.a, { initialValue: initial?.a, onFlush: onFlush?.a }),
  b: localParam(DEFAULT_TRANSFORMS.b, { initialValue: initial?.b, onFlush: onFlush?.b }),
  h: localParam(DEFAULT_TRANSFORMS.h, { initialValue: initial?.h, onFlush: onFlush?.h }),
  k: localParam(DEFAULT_TRANSFORMS.k, { initialValue: initial?.k, onFlush: onFlush?.k }),
  p: localParam(DEFAULT_P, { initialValue: initial?.p, onFlush: onFlush?.p }),
  center: localParam(defaultCenter, { initialValue: initial?.center, onFlush: onFlush?.center }),
  scale: localParam(defaultScale, { initialValue: initial?.scale, onFlush: onFlush?.scale }),
})

const defaultParams = createLocalFunctionViewerParams()

export const FunctionViewerParamsContext = createContext<FunctionViewerParams>(defaultParams)

export const useFunctionViewerParams = (): FunctionViewerParams => useContext(FunctionViewerParamsContext)

export const useFuncParam = () => useParam(useFunctionViewerParams().func)

export const useTransformParam = (param: TransformParam) => {
  const def = useFunctionViewerParams()[param]
  const [value, setValue, flush] = useParam(def)
  return [value, setValue, flush, def.defaultValue] as const
}

export const usePParam = () => useParam(useFunctionViewerParams().p)
