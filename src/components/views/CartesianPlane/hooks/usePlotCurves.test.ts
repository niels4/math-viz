import { afterEach, describe, expect, it, vi } from "vitest"

import { act, renderHook } from "#test"

import type { PlotFunction } from "../draw/drawCartesianPlane"
import { canAnimate, usePlotCurves } from "./usePlotCurves"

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
  vi.restoreAllMocks()
})

describe("canAnimate", () => {
  it("returns false when prefers-reduced-motion matches and true otherwise", () => {
    mockReducedMotion(true)
    expect(canAnimate()).toBe(false)

    mockReducedMotion(false)
    expect(canAnimate()).toBe(true)
  })
})

describe("usePlotCurves", () => {
  it("renders the initial function whole with no animation", async () => {
    mockReducedMotion(false)
    const { pendingCount } = mockAnimationFrames()
    const quadratic: PlotFunction = (x) => x * x

    const { result, unmount } = await renderHook(() => usePlotCurves(quadratic))
    expect(result.current).toEqual([{ fn: quadratic, alpha: 1, drawTo: 1 }])
    expect(pendingCount()).toBe(0)
    await unmount()
  })

  it("fades the previous curve over 160 ms while drawing the new curve over 900 ms", async () => {
    mockReducedMotion(false)
    const { runFrame, pendingCount } = mockAnimationFrames()
    const firstFrameMs = 1000 / 60
    const quadratic: PlotFunction = (x) => x * x
    const sine: PlotFunction = (x) => Math.sin(x)

    const { result, rerender, unmount } = await renderHook(
      ({ fn }: { fn: PlotFunction } = { fn: quadratic }) => usePlotCurves(fn),
      { initialProps: { fn: quadratic } },
    )

    await act(async () => {
      await rerender({ fn: sine })
    })

    expect(result.current).toEqual([
      { fn: quadratic, alpha: 1, drawTo: 1 },
      { fn: sine, alpha: 1, drawTo: 0 },
    ])
    expect(pendingCount()).toBe(1)

    await runFrame(0)
    await runFrame(80 - firstFrameMs)
    expect(result.current).toHaveLength(2)
    expect(result.current[0]?.fn).toBe(quadratic)
    expect(result.current[0]?.alpha).toBeCloseTo(0.5, 4)
    expect(result.current[0]?.drawTo).toBe(1)
    expect(result.current[1]?.fn).toBe(sine)
    expect(result.current[1]?.alpha).toBe(1)
    expect(result.current[1]?.drawTo).toBeCloseTo(4 * (80 / 900) ** 3, 6)

    await runFrame(160 - firstFrameMs)
    expect(result.current).toHaveLength(1)
    expect(result.current[0]?.fn).toBe(sine)
    expect(result.current[0]?.drawTo).toBeCloseTo(4 * (160 / 900) ** 3, 6)

    await runFrame(450 - firstFrameMs)
    expect(result.current).toHaveLength(1)
    expect(result.current[0]?.fn).toBe(sine)
    expect(result.current[0]?.drawTo).toBeCloseTo(0.5, 6)

    await runFrame(900 - firstFrameMs)
    expect(result.current).toEqual([{ fn: sine, alpha: 1, drawTo: 1 }])
    expect(pendingCount()).toBe(0)

    await unmount()
  })

  it("shows the interrupted curve whole and restarts when switching mid-flight", async () => {
    mockReducedMotion(false)
    const { runFrame } = mockAnimationFrames()
    const step = 1000 / 60
    const linear: PlotFunction = (x) => x
    const quadratic: PlotFunction = (x) => x * x
    const cubic: PlotFunction = (x) => x * x * x

    const { result, rerender, unmount } = await renderHook(
      ({ fn }: { fn: PlotFunction } = { fn: linear }) => usePlotCurves(fn),
      { initialProps: { fn: linear } },
    )

    await act(async () => {
      await rerender({ fn: quadratic })
    })

    let clock = 0
    await runFrame(clock)
    clock += 450 - step
    await runFrame(clock)
    expect(result.current[0]?.fn).toBe(quadratic)
    expect(result.current[0]?.drawTo).toBeCloseTo(0.5, 4)

    await act(async () => {
      await rerender({ fn: cubic })
    })
    expect(result.current).toEqual([
      { fn: quadratic, alpha: 1, drawTo: 1 },
      { fn: cubic, alpha: 1, drawTo: 0 },
    ])

    for (let i = 0; i < 5; i++) {
      clock += step
      await runFrame(clock)
    }
    const elapsed = 5 * step
    expect(result.current).toHaveLength(2)
    expect(result.current[0]?.fn).toBe(quadratic)
    expect(result.current[0]?.alpha).toBeCloseTo(1 - elapsed / 160, 4)
    expect(result.current[1]?.fn).toBe(cubic)
    expect(result.current[1]?.drawTo).toBeCloseTo(4 * (elapsed / 900) ** 3, 6)

    await unmount()
  })

  it("switches in one frame with no animation under reduced motion", async () => {
    mockReducedMotion(true)
    const { pendingCount } = mockAnimationFrames()
    const quadratic: PlotFunction = (x) => x * x
    const sine: PlotFunction = (x) => Math.sin(x)

    const { result, rerender, unmount } = await renderHook(
      ({ fn }: { fn: PlotFunction } = { fn: quadratic }) => usePlotCurves(fn),
      { initialProps: { fn: quadratic } },
    )

    await act(async () => {
      await rerender({ fn: sine })
    })

    expect(result.current).toEqual([{ fn: sine, alpha: 1, drawTo: 1 }])
    expect(pendingCount()).toBe(0)

    await unmount()
  })
})
