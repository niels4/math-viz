import { queryParamAtom } from "#src/components/router/queryParamAtom"
import {
  defaultCenter,
  defaultScale,
  maxScale,
  minScale,
} from "#src/components/views/CartesianPlane/constants"
import { FunctionViewer } from "#src/components/views/FunctionViewer/FunctionViewer"
import { isFunctionSlug, type FunctionSlug } from "#src/components/views/FunctionViewer/state/baseFunctions"
import type { FunctionViewerParams } from "#src/components/views/FunctionViewer/state/paramsContext"
import { DEFAULT_FUNC, DEFAULT_P, DEFAULT_TRANSFORMS } from "#src/components/views/FunctionViewer/state/state"
import { parseNumber } from "#src/util/format"

const numberParam = (key: string, defaultValue: number, isScale: boolean) =>
  queryParamAtom<number>(key, {
    parse: (raw) => {
      const n = raw == null ? null : parseNumber(raw)
      return n !== null && !(isScale && n === 0) ? n : undefined
    },
    serialize: (v) => String(Number(v.toFixed(3))),
    defaultValue,
  })

const params: FunctionViewerParams = {
  func: queryParamAtom<FunctionSlug>("func", {
    parse: (raw) => (raw != null && isFunctionSlug(raw) ? raw : undefined),
    serialize: (v) => v,
    defaultValue: DEFAULT_FUNC,
  }),

  a: numberParam("a", DEFAULT_TRANSFORMS.a, true),
  b: numberParam("b", DEFAULT_TRANSFORMS.b, true),
  h: numberParam("h", DEFAULT_TRANSFORMS.h, false),
  k: numberParam("k", DEFAULT_TRANSFORMS.k, false),

  p: numberParam("p", DEFAULT_P, false),

  center: queryParamAtom<[number, number]>("center", {
    parse: (raw) => {
      if (raw == null) {
        return undefined
      }
      const parts = raw.split(",")
      if (parts.length !== 2) {
        return undefined
      }
      const x = Number(parts[0])
      const y = Number(parts[1])
      return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : undefined
    },
    serialize: ([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`,
    defaultValue: defaultCenter,
    debounceMs: 200,
  }),

  scale: queryParamAtom<number>("scale", {
    parse: (raw) => {
      if (raw == null) {
        return undefined
      }
      const n = Number(raw)
      return Number.isFinite(n) && n >= minScale && n <= maxScale ? n : undefined
    },
    serialize: (v) => String(Number(v.toPrecision(3))),
    defaultValue: defaultScale,
    debounceMs: 200,
  }),
}

const FunctionViewerPage = () => <FunctionViewer params={params} />

export default FunctionViewerPage
