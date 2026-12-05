import { getDefaultStore } from "jotai"
import { afterEach, describe, expect, it } from "vitest"

import { act, isBrowser, render, updateLocationHash } from "#test"

import { highlightAtoms, jumpsAtom, type TransformParam } from "../../state/state.ts"
import { TransformRow } from "./TransformRow.tsx"

const renderRow = async (param: TransformParam) => {
  const store = getDefaultStore()
  const result = await render(
    <div style={{ width: 334 }}>
      <TransformRow param={param} />
    </div>,
  )
  const row = result.container.querySelector(`[data-param="${param}"]`) as HTMLDivElement
  return { ...result, store, row }
}

afterEach(async () => {
  getDefaultStore().set(jumpsAtom, [])
  await updateLocationHash("")
})

describe("TransformRow", () => {
  it("renders flip button only on scale rows and keeps a constant 24 px reset slot", async () => {
    await updateLocationHash("#function-viewer?a=1&k=0")
    const scaleRow = await renderRow("a")
    expect(scaleRow.row.querySelector('button[aria-label="Flip upside down"]')).not.toBeNull()
    expect(scaleRow.row.querySelector('button[aria-label^="Reset"]')).toBeNull()
    await scaleRow.unmount()

    const shiftRow = await renderRow("k")
    expect(shiftRow.row.querySelector('button[aria-label="Flip upside down"]')).toBeNull()
    expect(shiftRow.row.querySelector('button[aria-label="Mirror left to right"]')).toBeNull()
    await shiftRow.unmount()
  })

  it("blurs flip button on pointer click but keeps focus on keyboard activation", async () => {
    await updateLocationHash("#function-viewer?a=2")
    const { row, store, unmount } = await renderRow("a")
    const flip = row.querySelector('button[aria-label="Flip upside down"]') as HTMLButtonElement
    await expect.poll(() => (row.querySelector("input") as HTMLInputElement).value).toBe("2.00")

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
    await updateLocationHash("#function-viewer?k=-3")
    const { row, store, unmount } = await renderRow("k")
    await expect.poll(() => row.querySelector('button[aria-label="Reset y shift to 0"]')).not.toBeNull()
    const reset = row.querySelector('button[aria-label="Reset y shift to 0"]') as HTMLButtonElement
    expect(reset.tabIndex).toBe(-1)

    await act(() => {
      reset.click()
    })
    expect(store.get(jumpsAtom)).toEqual([{ param: "k", from: -3, to: 0 }])
    expect(row.querySelector('button[aria-label="Reset y shift to 0"]')).toBeNull()
    await expect.poll(() => window.location.hash).not.toContain("k=")

    await unmount()
  })

  it("syncs hover and focus with highlightAtoms", async () => {
    await updateLocationHash("#function-viewer?h=1")
    const { row, store, unmount } = await renderRow("h")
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
      await updateLocationHash("#function-viewer?a=2")
      const { row, unmount } = await renderRow("a")
      await expect.poll(() => row.querySelector('button[aria-label="Reset y scale to 1"]')).not.toBeNull()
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
