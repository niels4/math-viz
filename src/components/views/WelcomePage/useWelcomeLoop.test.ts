import { afterEach, describe, expect, it, vi } from "vitest"

import { act, renderHook } from "#test"

import { useWelcomeLoop } from "./useWelcomeLoop"
import { loopAt, welcomeStill } from "./welcomeLoop"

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

describe("useWelcomeLoop", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("returns welcomeStill without requesting animation frames when reduced motion is enabled", async () => {
    mockReducedMotion(true)
    const raf = vi.spyOn(window, "requestAnimationFrame")

    const { result } = await renderHook(() => useWelcomeLoop())

    expect(result.current).toEqual(welcomeStill)
    expect(raf).not.toHaveBeenCalled()
  })

  it("advances elapsed time via requestAnimationFrame, caps frame gaps at 50 ms, and cancels on unmount", async () => {
    mockReducedMotion(false)
    let nextId = 1
    const callbacks = new Map<number, FrameRequestCallback>()
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextId++
      callbacks.set(id, cb)
      return id
    })
    const cancel = vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      callbacks.delete(id)
    })

    const flushFrame = async (now: number) => {
      const pending = Array.from(callbacks.entries())
      callbacks.clear()
      await act(() => {
        for (const [, cb] of pending) {
          cb(now)
        }
      })
    }

    const { result, unmount } = await renderHook(() => useWelcomeLoop())

    expect(result.current).toEqual(loopAt(0))
    expect(callbacks.size).toBe(1)

    await flushFrame(1000)
    expect(result.current).toEqual(loopAt(1000 / 60))

    let now = 1000
    for (let i = 0; i < 30; i++) {
      now += 200
      await flushFrame(now)
    }

    expect(result.current).toEqual(loopAt(1000 / 60 + 30 * 50))

    const pendingId = Array.from(callbacks.keys())[0]
    await unmount()
    expect(cancel).toHaveBeenCalledWith(pendingId)
  })
})
