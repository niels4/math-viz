import { afterEach, beforeAll, describe, expect, it } from "vitest"

import { renderHook, updateLocationHash } from "#test"

import { useSearchParams, useSetSearchParams } from "./router-hooks"

describe("Router search params", () => {
  afterEach(async () => {
    await updateLocationHash("")
  })

  describe("useSearchParams", () => {
    it("returns empty URLSearchParams when hash has no query", async () => {
      await updateLocationHash("")
      const { result } = await renderHook(() => useSearchParams())
      expect(result.current).toEqual(new URLSearchParams())
    })

    it("parses query params when no route is present", async () => {
      const searchString = "?param1=value1&param2=value2"
      await updateLocationHash(searchString)
      const { result } = await renderHook(() => useSearchParams())
      expect(result.current).toEqual(new URLSearchParams(searchString))
    })

    it("parses query params alongside a route", async () => {
      const searchString = "?param1=value1&param2=value2"
      await updateLocationHash(`#page-1${searchString}`)
      const { result } = await renderHook(() => useSearchParams())
      expect(result.current).toEqual(new URLSearchParams(searchString))
    })

    describe("subscription lifecycle", () => {
      beforeAll(async () => {
        await updateLocationHash("?param1=value1&param2=value2")
      })

      it("tracks updates while mounted and stops after unmount", async () => {
        const expected1 = new URLSearchParams("?param1=value1&param2=value2")
        const expected2 = new URLSearchParams("?param3=value3&param4=value4")

        const { result, unmount } = await renderHook(() => useSearchParams())
        expect(result.current).toEqual(expected1)

        await updateLocationHash("?param3=value3&param4=value4")
        expect(result.current).toEqual(expected2)

        await unmount()
        await updateLocationHash("?param5=value5")
        expect(result.current).toEqual(expected2)
      })
    })
  })

  describe("useSetSearchParams", () => {
    it("sets params on an empty hash", async () => {
      await updateLocationHash("")
      const { result } = await renderHook(() => useSetSearchParams())
      result.current({ param1: "value1", param2: "val2" })
      expect(window.location.hash).toBe("#?param1=value1&param2=val2")
    })

    it("updates existing keys, deletes null keys, and preserves untouched keys", async () => {
      await updateLocationHash("#?param1=value1&param2=val2&param3=three")
      const { result } = await renderHook(() => useSetSearchParams())
      result.current({ param2: null, param3: "four" })
      expect(window.location.hash).toBe("#?param1=value1&param3=four")
    })

    it("keeps literal commas unescaped", async () => {
      await updateLocationHash("")
      const { result } = await renderHook(() => useSetSearchParams())
      result.current({ center: "1.2500,-3.5000" }, { replaceHistory: true })
      expect(window.location.hash).toBe("#?center=1.2500,-3.5000")
    })

    it("uses history.replaceState without adding a history entry when replaceHistory is true", async () => {
      await updateLocationHash("#function-viewer")
      const lengthBefore = history.length
      const { result } = await renderHook(() => useSetSearchParams())
      result.current({ a: 2 }, { replaceHistory: true })
      expect(window.location.hash).toBe("#function-viewer?a=2")
      expect(history.length).toBe(lengthBefore)
    })
  })
})
