import { atom, getDefaultStore, useAtom, type PrimitiveAtom } from "jotai"
import { useCallback, useEffect } from "react"

import { getCurrentSearchParams, subscribeSearchParams, useSetSearchParams } from "./router-hooks"

export type ParamDef<T> = {
  defaultValue: T
  atom: PrimitiveAtom<T>
  equals: (a: T, b: T) => boolean
  onFlush?: (() => void) | undefined
}

export type QueryParamOptions<T> = {
  parse: (raw: string | null) => T | undefined
  serialize: (value: T) => string | number | null
  defaultValue: T
  debounceMs?: number
  equals?: (a: T, b: T) => boolean
}

export type QueryParamDef<T> = ParamDef<T> &
  QueryParamOptions<T> & {
    key: string
    debounceMs: number
  }

const isQueryParamDef = <T>(def: ParamDef<T>): def is QueryParamDef<T> => "key" in def

const defaultEquals = <T>(a: T, b: T): boolean => {
  if (Object.is(a, b)) {
    return true
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => Object.is(v, (b as unknown[])[i]))
  }
  return false
}

export const localParam = <T>(
  defaultValue: T,
  options?: {
    initialValue?: T | undefined
    equals?: ((a: T, b: T) => boolean) | undefined
    onFlush?: (() => void) | undefined
  },
): ParamDef<T> => ({
  defaultValue,
  atom: atom<T>(options?.initialValue ?? defaultValue),
  equals: options?.equals ?? defaultEquals,
  onFlush: options?.onFlush,
})

export const queryParamAtom = <T>(key: string, options: QueryParamOptions<T>): QueryParamDef<T> => {
  const { parse, serialize, defaultValue, debounceMs = 200, equals = defaultEquals } = options
  const initial = parse(getCurrentSearchParams().get(key)) ?? defaultValue
  return { key, parse, serialize, defaultValue, debounceMs, equals, atom: atom<T>(initial) }
}

const sameSerialized = <T>(def: QueryParamDef<T>, a: T, b: T): boolean =>
  String(def.serialize(a)) === String(def.serialize(b))

const pendingTimers = new Map<string, ReturnType<typeof setTimeout>>()

const toUrlValue = <T>(def: QueryParamDef<T>, next: T): string | number | null =>
  sameSerialized(def, next, def.defaultValue) ? null : def.serialize(next)

export const useParam = <T>(
  def: ParamDef<T>,
): readonly [T, (update: T | ((prev: T) => T), opts?: { flush?: boolean }) => void, () => void] => {
  const [value, setLive] = useAtom(def.atom)
  const setParams = useSetSearchParams()

  useEffect(() => {
    if (!isQueryParamDef(def)) {
      return
    }
    const store = getDefaultStore()
    let lastRaw: string | null | undefined
    const syncFromUrl = (params: URLSearchParams) => {
      const raw = params.get(def.key)
      if (raw === lastRaw) {
        return
      }
      lastRaw = raw
      const next = def.parse(raw) ?? def.defaultValue
      const current = store.get(def.atom)
      if (!sameSerialized(def, current, next)) {
        store.set(def.atom, next)
      }
    }
    syncFromUrl(getCurrentSearchParams())
    return subscribeSearchParams(syncFromUrl)
  }, [def])

  const flush = useCallback(
    (next: T) => {
      if (!isQueryParamDef(def)) {
        def.onFlush?.()
        return
      }
      const timer = pendingTimers.get(def.key)
      if (timer !== undefined) {
        clearTimeout(timer)
        pendingTimers.delete(def.key)
      }
      setParams({ [def.key]: toUrlValue(def, next) }, { replaceHistory: true })
    },
    [def, setParams],
  )

  const set = useCallback(
    (update: T | ((prev: T) => T), opts?: { flush?: boolean }) => {
      const store = getDefaultStore()
      const current = store.get(def.atom)
      const next = typeof update === "function" ? (update as (prev: T) => T)(current) : update
      if (def.equals(current, next)) {
        return
      }
      setLive(next)
      if (!isQueryParamDef(def)) {
        if (opts?.flush === true) {
          def.onFlush?.()
        }
        return
      }
      if (opts?.flush === true) {
        flush(next)
        return
      }
      const timer = pendingTimers.get(def.key)
      if (timer !== undefined) {
        clearTimeout(timer)
      }
      pendingTimers.set(
        def.key,
        setTimeout(() => {
          pendingTimers.delete(def.key)
          setParams({ [def.key]: toUrlValue(def, next) }, { replaceHistory: true })
        }, def.debounceMs),
      )
    },
    [def, setLive, setParams, flush],
  )

  const flushCurrent = useCallback(() => {
    flush(getDefaultStore().get(def.atom))
  }, [def, flush])

  return [value, set, flushCurrent] as const
}

export const useQueryParam = useParam
