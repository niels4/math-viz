import { useTransformParam } from "./paramsContext.ts"
import type { TransformParam } from "./state.ts"

export const useReset = (
  param: TransformParam,
): {
  changed: boolean
  defaultValue: number
  jump: { param: TransformParam; from: number; to: number }
  reset: () => void
} => {
  const [value, setValue, , defaultValue] = useTransformParam(param)
  return {
    changed: value !== defaultValue,
    defaultValue,
    jump: { param, from: value, to: defaultValue },
    reset: () => setValue(defaultValue, { flush: true }),
  }
}
