import { getDefaultStore } from "jotai"
import { afterEach, describe, expect, it, vi } from "vitest"

import { act, isBrowser, render, selectionMayStart, toElement } from "#test"

import { FunctionViewerParamsProvider } from "../../../state/FunctionViewerParamsProvider"
import {
  createLocalFunctionViewerParams,
  type InitialFunctionViewerValues,
} from "../../../state/paramsContext"
import { jumpsAtom, scrubModeAtoms, type TransformParam } from "../../../state/state.ts"
import { nudged, SCALE_PER_PX, scrubbed, scrubMode, SHIFT_PER_PX, wheelDx } from "./scrub.ts"
import { ScrubValue } from "./ScrubValue.tsx"

const TWO_DECIMAL_PATTERN = /^−?\d+\.\d{2}$/

const pointerEvent = (
  type: string,
  init: {
    clientX: number
    pointerId?: number
    button?: number
    pointerType?: string
    ctrlKey?: boolean
    metaKey?: boolean
    shiftKey?: boolean
  },
) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX,
    pointerId: init.pointerId ?? 1,
    button: init.button ?? 0,
    pointerType: init.pointerType ?? "mouse",
    ctrlKey: init.ctrlKey ?? false,
    metaKey: init.metaKey ?? false,
    shiftKey: init.shiftKey ?? false,
  })

const renderBox = async (
  param: TransformParam,
  id = `scrub_${param}_test`,
  initial?: InitialFunctionViewerValues,
) => {
  const store = getDefaultStore()
  const onFlush = vi.fn()
  const params = createLocalFunctionViewerParams(initial, { [param]: onFlush })
  const result = await render(
    <FunctionViewerParamsProvider params={params}>
      <div
        style={{ position: "relative", anchorName: `--${id}`, width: 334, height: 44 } as React.CSSProperties}
      >
        <ScrubValue id={id} param={param} />
      </div>
    </FunctionViewerParamsProvider>,
  )
  const input = result.container.querySelector("input") as HTMLInputElement
  const box = input.parentElement as HTMLDivElement
  return { ...result, store, input, box, onFlush }
}

afterEach(() => {
  vi.useRealTimers()
  getDefaultStore().set(jumpsAtom, [])
})

describe("scrub math", () => {
  it("exports expected drag rates and strictly two modes ignoring Shift", () => {
    expect(SHIFT_PER_PX).toBe(0.02)
    expect(SCALE_PER_PX).toBe(0.002)
    expect(scrubMode({ ctrlKey: false, metaKey: false })).toBe("coarse")
    expect(scrubMode({ ctrlKey: true, metaKey: false })).toBe("snap")
    expect(scrubMode({ ctrlKey: false, metaKey: true })).toBe("snap")
  })

  it("computes coarse and snap drag values for shifts and scales", () => {
    expect(scrubbed(0, 30, false, "coarse")).toBe(0.6)
    expect(scrubbed(0.6, 3, false, "coarse")).toBe(0.66)
    expect(scrubbed(2, 347, true, "coarse")).toBe(4)
    expect(scrubbed(2, -3000, true, "coarse")).toBe(0.01)
    expect(scrubbed(-2, -3000, true, "coarse")).toBe(-0.01)
    expect(scrubbed(2, 40, true, "coarse")).toBe(2.17)
    expect(scrubbed(-2, 40, true, "coarse")).toBe(-2.17)
    expect(scrubbed(0.6, 0, false, "snap")).toBe(1)
    expect(scrubbed(1, 60, false, "snap")).toBe(2)
    expect(scrubbed(1, 100, true, "snap")).toBe(1.25)
    expect(scrubbed(2, -2347, true, "snap")).toBe(0.25)
    expect(scrubbed(0.1, 0, true, "snap")).toBe(0.25)
    expect(scrubbed(1, -200, true, "snap")).toBe(0.75)
  })

  it("computes typing-field nudges with scale magnitude floor preserving sign", () => {
    expect(nudged(2.5, false, 0.1)).toBe(2.6)
    expect(nudged(2.6, false, 0.01)).toBe(2.61)
    expect(nudged(-0.05, true, -0.01)).toBe(-0.04)
    expect(nudged(-0.04, true, -0.1)).toBe(-0.01)
    expect(nudged(1, true, -0.1)).toBe(0.9)
    expect(nudged(-0.37, true, -0.1)).toBe(-0.27)
    expect(nudged(0.005, true, -0.1)).toBe(0.005)
  })

  it("converts pixel and line wheel events to drag pixels", () => {
    expect(wheelDx(new WheelEvent("wheel", { deltaY: 100, deltaMode: 0 }))).toBe(-15)
    expect(wheelDx(new WheelEvent("wheel", { deltaY: -100, deltaMode: 0 }))).toBe(15)
    expect(wheelDx(new WheelEvent("wheel", { deltaY: 3, deltaMode: 1 }))).toBeCloseTo(-7.2)
  })
})

describe("ScrubValue", () => {
  it("produces identical values for a Shift drag and a plain drag (strictly two drag modes)", async () => {
    const plainK = await renderBox("k", "plain_k", { k: -3, a: 2 })
    expect(plainK.input.value).toBe("−3.00")
    await act(() => {
      plainK.box.dispatchEvent(pointerEvent("pointerdown", { clientX: 100 }))
      plainK.box.dispatchEvent(pointerEvent("pointermove", { clientX: 133 }))
      plainK.box.dispatchEvent(pointerEvent("pointerup", { clientX: 133 }))
    })
    const plainKValue = plainK.input.value
    await plainK.unmount()

    const shiftK = await renderBox("k", "shift_k", { k: -3, a: 2 })
    expect(shiftK.input.value).toBe("−3.00")
    await act(() => {
      shiftK.box.dispatchEvent(pointerEvent("pointerdown", { clientX: 100, shiftKey: true }))
      shiftK.box.dispatchEvent(pointerEvent("pointermove", { clientX: 133, shiftKey: true }))
      shiftK.box.dispatchEvent(pointerEvent("pointerup", { clientX: 133, shiftKey: true }))
    })
    expect(shiftK.input.value).toBe(plainKValue)
    expect(shiftK.input.value).toBe("−2.34")
    await shiftK.unmount()

    const plainA = await renderBox("a", "plain_a", { a: 2 })
    expect(plainA.input.value).toBe("2.00")
    await act(() => {
      plainA.box.dispatchEvent(pointerEvent("pointerdown", { clientX: 100 }))
      plainA.box.dispatchEvent(pointerEvent("pointermove", { clientX: 140 }))
      plainA.box.dispatchEvent(pointerEvent("pointerup", { clientX: 140 }))
    })
    const plainAValue = plainA.input.value
    await plainA.unmount()

    const shiftA = await renderBox("a", "shift_a", { a: 2 })
    expect(shiftA.input.value).toBe("2.00")
    await act(() => {
      shiftA.box.dispatchEvent(pointerEvent("pointerdown", { clientX: 100, shiftKey: true }))
      shiftA.box.dispatchEvent(pointerEvent("pointermove", { clientX: 140, shiftKey: true }))
      shiftA.box.dispatchEvent(pointerEvent("pointerup", { clientX: 140, shiftKey: true }))
    })
    expect(shiftA.input.value).toBe(plainAValue)
    expect(shiftA.input.value).toBe("2.17")
    await shiftA.unmount()
  })

  it("keeps two decimals and U+2212 on every frame across plain drag, Shift drag, snap toggle, off-grid start, wheel, and nudge", async () => {
    const { box, input, unmount } = await renderBox("k", "pitfall1_k", { k: 0.066 })
    expect(input.value).toBe("0.07")
    const frames: string[] = [input.value]

    await act(() => {
      box.dispatchEvent(pointerEvent("pointerdown", { clientX: 100 }))
    })
    for (const x of [104, 108, 115, 95, 97, 96, 80]) {
      await act(() => {
        box.dispatchEvent(pointerEvent("pointermove", { clientX: x }))
      })
      frames.push(input.value)
    }
    await act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", shiftKey: true }))
      box.dispatchEvent(pointerEvent("pointermove", { clientX: 85, shiftKey: true }))
    })
    frames.push(input.value)
    await act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Control", ctrlKey: true }))
    })
    frames.push(input.value)
    await act(() => {
      box.dispatchEvent(pointerEvent("pointermove", { clientX: 150, ctrlKey: true }))
    })
    frames.push(input.value)
    await act(() => {
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "Control", ctrlKey: false }))
      box.dispatchEvent(pointerEvent("pointerup", { clientX: 150 }))
    })
    frames.push(input.value)

    await act(() => {
      box.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, cancelable: true }))
    })
    frames.push(input.value)
    await act(() => {
      box.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, shiftKey: true, cancelable: true }))
    })
    frames.push(input.value)

    await act(() => {
      input.focus()
    })
    await act(() => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }))
    })
    frames.push(input.value)
    await act(() => {
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", shiftKey: true, bubbles: true, cancelable: true }),
      )
    })
    frames.push(input.value)

    for (const frame of frames) {
      expect(frame).toMatch(TWO_DECIMAL_PATTERN)
      expect(frame.includes("-")).toBe(false)
    }

    await unmount()
  })

  it("opens the ruler during drag, toggles snap mid-drag, and flushes on release", async () => {
    const { box, input, container, store, unmount, onFlush } = await renderBox("k", "drag_k", { k: -3 })
    expect(input.value).toBe("−3.00")

    await act(() => {
      box.dispatchEvent(pointerEvent("pointerdown", { clientX: 100 }))
      box.dispatchEvent(pointerEvent("pointermove", { clientX: 102 }))
    })
    expect(box.getAttribute("data-mode")).toBeNull()
    expect(store.get(scrubModeAtoms.k)).toBeNull()

    await act(() => {
      box.dispatchEvent(pointerEvent("pointermove", { clientX: 140 }))
    })
    expect(box.getAttribute("data-mode")).toBe("coarse")
    expect(store.get(scrubModeAtoms.k)).toBe("coarse")
    expect(input.value).toBe("−2.20")
    expect(container.querySelector('[data-mode="coarse"]')).not.toBeNull()

    await act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Control", ctrlKey: true }))
    })
    expect(box.getAttribute("data-mode")).toBe("snap")
    expect(input.value).toBe("−2.00")

    await act(() => {
      box.dispatchEvent(pointerEvent("pointermove", { clientX: 200, ctrlKey: true }))
    })
    expect(input.value).toBe("−1.00")

    await act(() => {
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "Control", ctrlKey: false }))
    })
    expect(box.getAttribute("data-mode")).toBe("coarse")
    expect(input.value).toBe("−1.00")

    await act(() => {
      box.dispatchEvent(pointerEvent("pointerup", { clientX: 200 }))
    })
    expect(box.getAttribute("data-mode")).toBeNull()
    expect(store.get(scrubModeAtoms.k)).toBeNull()
    expect(onFlush).toHaveBeenCalledTimes(1)

    await unmount()
  })

  it("cancels text selection during press until release", async () => {
    const { box, unmount } = await renderBox("k", "select_k", { k: 0 })

    expect(selectionMayStart(box)).toBe(true)
    await act(() => {
      box.dispatchEvent(pointerEvent("pointerdown", { clientX: 100, pointerId: 7 }))
    })
    expect(selectionMayStart(box)).toBe(false)
    await act(() => {
      window.dispatchEvent(pointerEvent("pointerup", { clientX: 100, pointerId: 7 }))
    })
    expect(selectionMayStart(box)).toBe(true)

    await unmount()
  })

  it("supports click-to-type, drafts, Enter commit, invalid/zero revert, Escape restore, and double-click reset", async () => {
    const { box, input, store, unmount } = await renderBox("a", "type_a", { a: 2 })
    expect(input.value).toBe("2.00")

    await act(() => {
      box.dispatchEvent(pointerEvent("pointerdown", { clientX: 100 }))
      box.dispatchEvent(pointerEvent("pointerup", { clientX: 100 }))
    })
    expect(document.activeElement).toBe(input)
    expect(document.body.querySelector('[role="tooltip"]')?.textContent).toContain("nudge 0.1")

    const setInputValue = (val: string) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, val)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    }

    await act(() => {
      setInputValue("0")
    })
    expect(input.value).toBe("0")
    await act(() => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    })
    expect(input.value).toBe("2.00")

    await act(() => {
      setInputValue("3.5")
    })
    await act(() => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    })
    expect(input.value).toBe("3.50")
    expect(document.activeElement).toBe(input)

    await act(() => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    })
    expect(document.activeElement).not.toBe(input)
    expect(input.value).toBe("2.00")
    expect(store.get(jumpsAtom)).toEqual([{ param: "a", from: 3.5, to: 2 }])

    store.set(jumpsAtom, [])
    await act(() => {
      box.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    })
    expect(input.value).toBe("1.00")
    expect(store.get(jumpsAtom)).toEqual([{ param: "a", from: 2, to: 1 }])

    store.set(jumpsAtom, [])
    await act(() => {
      box.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    })
    expect(input.value).toBe("1.00")
    expect(store.get(jumpsAtom)).toEqual([])

    await unmount()
  })

  it("scrubs on wheel when unfocused (ignoring Shift) and leaves value alone when focused", async () => {
    const { box, input, unmount } = await renderBox("k", "wheel_k", { k: -3 })
    expect(input.value).toBe("−3.00")

    await act(() => {
      box.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, cancelable: true }))
    })
    expect(input.value).toBe("−3.30")

    await act(() => {
      box.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, shiftKey: true, cancelable: true }))
    })
    expect(input.value).toBe("−3.00")

    await act(() => {
      input.focus()
    })
    await act(() => {
      box.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, cancelable: true }))
    })
    expect(input.value).toBe("−3.00")

    await unmount()
  })

  it("portals hover tip to document.body after 400 ms for mouse only", async () => {
    const { box, unmount } = await renderBox("k", "tip_k", { k: 0 })
    vi.useFakeTimers()

    await act(() => {
      box.dispatchEvent(pointerEvent("pointerover", { clientX: 50, pointerType: "touch" }))
    })
    await act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(document.body.querySelector('[role="tooltip"]')).toBeNull()

    await act(() => {
      box.dispatchEvent(pointerEvent("pointerout", { clientX: 50, pointerType: "touch" }))
      box.dispatchEvent(pointerEvent("pointerover", { clientX: 50, pointerType: "mouse" }))
    })
    await act(() => {
      vi.advanceTimersByTime(399)
    })
    expect(document.body.querySelector('[role="tooltip"]')).toBeNull()

    await act(() => {
      vi.advanceTimersByTime(1)
    })
    const tip = document.body.querySelector('[role="tooltip"]') as HTMLElement | null
    expect(tip).not.toBeNull()
    expect(tip?.parentElement).toBe(document.body)
    expect(tip?.textContent).toContain("Drag")
    expect(tip?.textContent).toContain("back")
    expect(tip?.textContent).toContain("0")

    await act(() => {
      box.dispatchEvent(pointerEvent("pointerout", { clientX: 50, pointerType: "mouse" }))
    })
    expect(document.body.querySelector('[role="tooltip"]')).toBeNull()

    await unmount()
  })

  it.runIf(isBrowser())(
    "anchors portaled tip below row without clipping inside an overflow container",
    async () => {
      const id = "portal_clip_k"
      const result = await render(
        <FunctionViewerParamsProvider initial={{ k: -3 }}>
          <div style={{ width: 200, height: 60, overflow: "auto", padding: 8 }}>
            <div
              data-testid="row-anchor"
              style={
                { position: "relative", anchorName: `--${id}`, width: 334, height: 44 } as React.CSSProperties
              }
            >
              <ScrubValue id={id} param="k" />
            </div>
          </div>
        </FunctionViewerParamsProvider>,
      )
      const input = result.container.querySelector("input") as HTMLInputElement
      const rowEl = toElement(result.getByTestId("row-anchor"))

      await act(() => {
        input.focus()
      })
      const tip = document.body.querySelector('[role="tooltip"]') as HTMLElement
      expect(tip).not.toBeNull()
      expect(tip.parentElement).toBe(document.body)
      const rowRect = rowEl.getBoundingClientRect()
      const tipRect = tip.getBoundingClientRect()
      expect(tipRect.top).toBeGreaterThanOrEqual(rowRect.bottom)
      expect(tipRect.width).toBeGreaterThan(200)

      await result.unmount()
    },
  )
})
