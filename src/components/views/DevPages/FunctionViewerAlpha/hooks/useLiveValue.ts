import { useLayoutEffect, useRef, type RefObject } from "react"

export const useLiveValue = <T>(value: T): RefObject<T> => {
  const live = useRef(value)
  useLayoutEffect(() => {
    live.current = value
  })
  return live
}
