import { getDefaultStore } from "jotai"
import { afterEach, describe, expect, it, vi } from "vitest"

import { act, renderHook } from "#test"

import { jumpsAtom } from "../state/state"
import type { Transform } from "./transformCurves"
import { useShownTransform } from "./useShownTransform"

const mockReducedMotion = (reduced: boolean) => {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: reduced && query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  )
}

const mockAnimationFrames = () => {
  let nextId = 1
  const callbacks = new Map<number, FrameRequestCallback>()

  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    const id = nextId++
    callbacks.set(id, cb)
    return id
  })
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
    callbacks.delete(id)
  })

  const runFrame = async (timestamp: number) => {
    const entries = [...callbacks.entries()]
    callbacks.clear()
    await act(() => {
      for (const [, cb] of entries) {
        cb(timestamp)
      }
    })
  }

  return { runFrame, pendingCount: () => callbacks.size }
}

afterEach(() => {
  getDefaultStore().set(jumpsAtom, [])
  vi.restoreAllMocks()
})

describe("useShownTransform", () => {
  it("springs a flipped parameter over 1000 ms without overshoot", async () => {
    mockReducedMotion(false)
    const { runFrame, pendingCount } = mockAnimationFrames()
    const step = 1000 / 60
    const initial: Transform = { a: 2, b: 1, h: 0, k: 0 }
    const flipped: Transform = { a: -2, b: 1, h: 0, k: 0 }

    const { result, rerender, unmount } = await renderHook(
      (transform: Transform = initial) => useShownTransform(transform),
      { initialProps: initial },
    )

    expect(result.current).toEqual(initial)

    await act(async () => {
      getDefaultStore().set(jumpsAtom, [{ param: "a", from: 2, to: -2 }])
      await rerender(flipped)
    })

    expect(result.current.a).toBe(2)
    expect(getDefaultStore().get(jumpsAtom)).toEqual([])
    expect(pendingCount()).toBe(1)

    let clock = 0
    for (let i = 0; i < 6; i++) {
      await runFrame(clock)
      clock += step
    }
    expect(result.current.a).toBeCloseTo(1.066, 2)

    for (let i = 0; i < 6; i++) {
      await runFrame(clock)
      clock += step
    }
    expect(result.current.a).toBeCloseTo(-0.189, 2)

    await runFrame(500 - step)
    expect(result.current.a).toBeCloseTo(-1.774, 2)

    await runFrame(1000 - step)
    expect(result.current).toEqual(flipped)
    expect(pendingCount()).toBe(0)

    await unmount()
  })

  it("interrupts cleanly from the currently shown value when flipped mid-flight", async () => {
    mockReducedMotion(false)
    const { runFrame, pendingCount } = mockAnimationFrames()
    const firstFrameMs = 1000 / 60
    const initial: Transform = { a: 2, b: 1, h: 0, k: 0 }
    const flipped: Transform = { a: -2, b: 1, h: 0, k: 0 }

    const { result, rerender, unmount } = await renderHook(
      (transform: Transform = initial) => useShownTransform(transform),
      { initialProps: initial },
    )

    await act(async () => {
      getDefaultStore().set(jumpsAtom, [{ param: "a", from: 2, to: -2 }])
      await rerender(flipped)
    })

    await runFrame(0)
    await runFrame(300 - firstFrameMs)
    const shownAt300 = result.current.a
    expect(shownAt300).toBeCloseTo(-1.044, 2)

    await act(async () => {
      getDefaultStore().set(jumpsAtom, [{ param: "a", from: -2, to: 2 }])
      await rerender(initial)
    })

    expect(result.current.a).toBeCloseTo(shownAt300, 6)

    await runFrame(400 - firstFrameMs)
    expect(result.current.a).toBeCloseTo(-0.333, 2)

    await runFrame(1300 - firstFrameMs)
    expect(result.current).toEqual(initial)
    expect(pendingCount()).toBe(0)

    await unmount()
  })

  it("springs multiple parameters simultaneously on Reset all", async () => {
    mockReducedMotion(false)
    const { runFrame, pendingCount } = mockAnimationFrames()
    const firstFrameMs = 1000 / 60
    const customized: Transform = { a: 3, b: 1, h: 2, k: 0 }
    const defaults: Transform = { a: 1, b: 1, h: 0, k: 0 }

    const { result, rerender, unmount } = await renderHook(
      (transform: Transform = customized) => useShownTransform(transform),
      { initialProps: customized },
    )

    await act(async () => {
      getDefaultStore().set(jumpsAtom, [
        { param: "a", from: 3, to: 1 },
        { param: "k", from: 0, to: 0 },
        { param: "b", from: 1, to: 1 },
        { param: "h", from: 2, to: 0 },
      ])
      await rerender(defaults)
    })

    expect(result.current).toEqual(customized)

    await runFrame(0)
    await runFrame(100 - firstFrameMs)
    expect(result.current.a).toBeCloseTo(2.533, 2)
    expect(result.current.h).toBeCloseTo(1.533, 2)
    expect(result.current.b).toBe(1)
    expect(result.current.k).toBe(0)

    await runFrame(200 - firstFrameMs)
    expect(result.current.a).toBeCloseTo(1.906, 2)
    expect(result.current.h).toBeCloseTo(0.906, 2)

    await runFrame(1000 - firstFrameMs)
    expect(result.current).toEqual(defaults)
    expect(pendingCount()).toBe(0)

    await unmount()
  })

  it("lets a live drag override a jumped parameter while others keep springing", async () => {
    mockReducedMotion(false)
    const { runFrame, pendingCount } = mockAnimationFrames()
    const firstFrameMs = 1000 / 60
    const customized: Transform = { a: 3, b: 1, h: 2, k: 0 }
    const defaults: Transform = { a: 1, b: 1, h: 0, k: 0 }

    const { result, rerender, unmount } = await renderHook(
      (transform: Transform = customized) => useShownTransform(transform),
      { initialProps: customized },
    )

    await act(async () => {
      getDefaultStore().set(jumpsAtom, [
        { param: "a", from: 3, to: 1 },
        { param: "h", from: 2, to: 0 },
      ])
      await rerender(defaults)
    })

    await runFrame(0)
    await runFrame(100 - firstFrameMs)
    expect(result.current.a).toBeCloseTo(2.533, 2)
    expect(result.current.h).toBeCloseTo(1.533, 2)

    await act(async () => {
      await rerender({ a: 2.25, b: 1, h: 0, k: 0 })
    })
    expect(result.current.a).toBe(2.25)
    expect(result.current.h).toBeCloseTo(1.533, 2)

    await runFrame(200 - firstFrameMs)
    expect(result.current.a).toBe(2.25)
    expect(result.current.h).toBeCloseTo(0.906, 2)

    await runFrame(1000 - firstFrameMs)
    expect(result.current).toEqual({ a: 2.25, b: 1, h: 0, k: 0 })
    expect(pendingCount()).toBe(0)

    await unmount()
  })

  it("applies jumps immediately with no spring under reduced motion", async () => {
    mockReducedMotion(true)
    const { pendingCount } = mockAnimationFrames()
    const initial: Transform = { a: 2, b: 1, h: 0, k: 0 }
    const flipped: Transform = { a: -2, b: 1, h: 0, k: 0 }

    const { result, rerender, unmount } = await renderHook(
      (transform: Transform = initial) => useShownTransform(transform),
      { initialProps: initial },
    )

    await act(async () => {
      getDefaultStore().set(jumpsAtom, [{ param: "a", from: 2, to: -2 }])
      await rerender(flipped)
    })

    expect(result.current).toEqual(flipped)
    expect(getDefaultStore().get(jumpsAtom)).toEqual([])
    expect(pendingCount()).toBe(0)

    await unmount()
  })
})
