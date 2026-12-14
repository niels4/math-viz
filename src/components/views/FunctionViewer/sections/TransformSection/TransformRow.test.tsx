import { getDefaultStore } from "jotai"
import { afterEach, describe, expect, it } from "vitest"

import { act, isBrowser, render } from "#test"

import { FunctionViewerParamsProvider } from "../../state/FunctionViewerParamsProvider"
import type { InitialFunctionViewerValues } from "../../state/paramsContext"
import { highlightAtoms, jumpsAtom, type TransformParam } from "../../state/state.ts"
import { TransformRow } from "./TransformRow.tsx"

const renderRow = async (param: TransformParam, initial?: InitialFunctionViewerValues) => {
  const store = getDefaultStore()
  const result = await render(
    <FunctionViewerParamsProvider initial={initial}>
      <div style={{ width: 334 }}>
        <TransformRow param={param} />
      </div>
    </FunctionViewerParamsProvider>,
  )
  const row = result.container.querySelector(`[data-param="${param}"]`) as HTMLDivElement
  return { ...result, store, row }
}

afterEach(() => {
  getDefaultStore().set(jumpsAtom, [])
})

describe("TransformRow", () => {
  it("renders flip button only on scale rows and keeps a constant 24 px reset slot", async () => {
    const scaleRow = await renderRow("a", { a: 1, k: 0 })
    expect(scaleRow.row.querySelector('button[aria-label="Flip upside down"]')).not.toBeNull()
    expect(scaleRow.row.querySelector('button[aria-label^="Reset"]')).toBeNull()
    await scaleRow.unmount()

    const shiftRow = await renderRow("k", { a: 1, k: 0 })
    expect(shiftRow.row.querySelector('button[aria-label="Flip upside down"]')).toBeNull()
    expect(shiftRow.row.querySelector('button[aria-label="Mirror left to right"]')).toBeNull()
    await shiftRow.unmount()
  })

  it("blurs flip button on pointer click but keeps focus on keyboard activation", async () => {
    const { row, store, unmount } = await renderRow("a", { a: 2 })
    const flip = row.querySelector('button[aria-label="Flip upside down"]') as HTMLButtonElement
    expect((row.querySelector("input") as HTMLInputElement).value).toBe("2.00")

    await act(() => {
      flip.focus()
    })
    expect(document.activeElement).toBe(flip)

    await act(() => {
      flip.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }))
    })
    expect(document.activeElement).not.toBe(flip)
    expect(flip.getAttribute("aria-pressed")).toBe("true")
    expect(store.get(jumpsAtom)).toEqual([{ param: "a", from: 2, to: -2 }])

    await act(() => {
      flip.focus()
    })
    await act(() => {
      flip.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }))
    })
    expect(document.activeElement).toBe(flip)
    expect(flip.getAttribute("aria-pressed")).toBe("false")
    expect(store.get(jumpsAtom)).toEqual([{ param: "a", from: -2, to: 2 }])

    await unmount()
  })

  it("resets a changed row with tabIndex -1 and pushes a jump", async () => {
    const { row, store, unmount } = await renderRow("k", { k: -3 })
    const reset = row.querySelector('button[aria-label="Reset y shift to 0"]') as HTMLButtonElement
    expect(reset).not.toBeNull()
    expect(reset.tabIndex).toBe(-1)

    await act(() => {
      reset.click()
    })
    expect(store.get(jumpsAtom)).toEqual([{ param: "k", from: -3, to: 0 }])
    expect(row.querySelector('button[aria-label="Reset y shift to 0"]')).toBeNull()
    expect((row.querySelector("input") as HTMLInputElement).value).toBe("0.00")

    await unmount()
  })

  it("syncs hover and focus with highlightAtoms", async () => {
    const { row, store, unmount } = await renderRow("h", { h: 1 })
    expect(store.get(highlightAtoms.h)).toBe(false)
    expect(row.hasAttribute("data-lit")).toBe(false)

    await act(() => {
      row.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }))
    })
    expect(store.get(highlightAtoms.h)).toBe(true)
    expect(row.hasAttribute("data-lit")).toBe(true)

    await act(() => {
      row.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }))
    })
    expect(store.get(highlightAtoms.h)).toBe(false)
    expect(row.hasAttribute("data-lit")).toBe(false)

    const input = row.querySelector("input") as HTMLInputElement
    await act(() => {
      input.focus()
    })
    expect(store.get(highlightAtoms.h)).toBe(true)
    expect(row.hasAttribute("data-lit")).toBe(true)

    await act(() => {
      input.blur()
    })
    expect(store.get(highlightAtoms.h)).toBe(false)

    await unmount()
  })

  it.runIf(isBrowser())(
    "keeps flip button position fixed when reset button appears, disappears, or hides during drag",
    async () => {
      const { row, unmount } = await renderRow("a", { a: 2 })
      const flip = row.querySelector('button[aria-label="Flip upside down"]') as HTMLButtonElement
      const reset = row.querySelector('button[aria-label="Reset y scale to 1"]') as HTMLButtonElement
      const box = row.querySelector("input")?.parentElement as HTMLDivElement

      const xChanged = flip.getBoundingClientRect().x

      await act(() => {
        box.dispatchEvent(
          new PointerEvent("pointerdown", { bubbles: true, clientX: 100, pointerId: 1, button: 0 }),
        )
        box.dispatchEvent(
          new PointerEvent("pointermove", { bubbles: true, clientX: 120, pointerId: 1, button: 0 }),
        )
      })
      expect(getComputedStyle(reset).display).toBe("none")
      expect(flip.getBoundingClientRect().x).toBe(xChanged)

      await act(() => {
        box.dispatchEvent(
          new PointerEvent("pointerup", { bubbles: true, clientX: 120, pointerId: 1, button: 0 }),
        )
      })
      await act(() => {
        reset.click()
      })
      expect(row.querySelector('button[aria-label="Reset y scale to 1"]')).toBeNull()
      expect(flip.getBoundingClientRect().x).toBe(xChanged)

      await unmount()
    },
  )
})
