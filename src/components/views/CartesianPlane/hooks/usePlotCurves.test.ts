import { afterEach, describe, expect, it, vi } from "vitest"

import { renderHook } from "#test"

import { canAnimate, usePlotCurves } from "./usePlotCurves"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("canAnimate", () => {
  it("returns false when prefers-reduced-motion matches and true otherwise", () => {
    const savedMatchMedia = window.matchMedia
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia
    expect(canAnimate()).toBe(false)

    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
    expect(canAnimate()).toBe(true)

    window.matchMedia = savedMatchMedia
  })
})

describe("usePlotCurves", () => {
  it("returns a single fully drawn static curve for the given function", async () => {
    const fn = (x: number) => x * x
    const { result } = await renderHook(() => usePlotCurves(fn))
    expect(result.current).toEqual([{ fn, alpha: 1, drawTo: 1 }])
  })
})
