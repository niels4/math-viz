import { useQueryParam } from "#src/components/router/queryParamAtom.ts"

import { transformParams } from "./queryParams.ts"
import type { TransformParam } from "./state.ts"

export const useReset = (
  param: TransformParam,
): {
  changed: boolean
  defaultValue: number
  jump: { param: TransformParam; from: number; to: number }
  reset: () => void
} => {
  const { defaultValue } = transformParams[param]
  const [value, setValue] = useQueryParam(transformParams[param])
  return {
    changed: value !== defaultValue,
    defaultValue,
    jump: { param, from: value, to: defaultValue },
    reset: () => setValue(defaultValue, { flush: true }),
  }
}
