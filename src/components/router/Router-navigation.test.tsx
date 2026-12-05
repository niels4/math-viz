import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { render, updateLocationHash } from "#test"

import { Router } from "./Router"

const CustomNotFound = () => <div data-testid="custom-not-found-view">Page not Found</div>
const RootView = () => <div data-testid="root-view">Root view</div>
const Page1 = () => (
  <div data-testid="page-1">
    Page 1 <a href="#page-2">page 2</a>
  </div>
)
const Page2 = () => <div data-testid="page-2">Page 2</div>
const Page3 = () => <div data-testid="page-3">Page 3</div>

describe("Router navigation", () => {
  it("renders the placeholder error view when routes is empty", async () => {
    const screen = await render(<Router routes={{}} />)
    await expect.element(screen.getByTestId("placeholder-error-view")).toBeVisible()
  })

  it("renders custom _not_found route when present", async () => {
    const screen = await render(<Router routes={{ _not_found: CustomNotFound }} />)
    await expect.element(screen.getByTestId("custom-not-found-view")).toBeVisible()
  })

  it("renders root route on empty hash", async () => {
    await updateLocationHash("")
    const screen = await render(<Router routes={{ "": RootView }} />)
    await expect.element(screen.getByTestId("root-view")).toBeVisible()
  })

  describe("initial non-root route", () => {
    beforeEach(async () => {
      await updateLocationHash("#page-1")
    })

    afterEach(async () => {
      await updateLocationHash("")
    })

    it("renders the matching route", async () => {
      const screen = await render(<Router routes={{ "page-1": Page1 }} />)
      await expect.element(screen.getByTestId("page-1")).toBeVisible()
    })
  })

  describe("Object.prototype route names", () => {
    afterEach(async () => {
      await updateLocationHash("")
    })

    const routes = { "": RootView, _not_found: CustomNotFound }

    it.each(Object.getOwnPropertyNames(Object.prototype))("renders _not_found for #%s", async (name) => {
      await updateLocationHash(`#${name}`)
      const screen = await render(<Router routes={routes} />)
      await expect.element(screen.getByTestId("custom-not-found-view")).toBeVisible()
    })
  })

  describe("link clicks", () => {
    beforeEach(async () => {
      await updateLocationHash("#page-1")
    })

    afterEach(async () => {
      await updateLocationHash("")
    })

    it("navigates when clicking an anchor link", async () => {
      const screen = await render(<Router routes={{ "page-1": Page1, "page-2": Page2 }} />)
      await expect.element(screen.getByTestId("page-1")).toBeVisible()
      await screen.getByText("page 2").click()
      await expect.element(screen.getByTestId("page-2")).toBeVisible()
    })
  })

  describe("hash updates and scroll reset", () => {
    beforeEach(async () => {
      await updateLocationHash("#page-1")
    })

    afterEach(async () => {
      vi.restoreAllMocks()
      await updateLocationHash("")
    })

    it("scrolls to top on route change and leaves scroll alone on query-only change", async () => {
      const scrollSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {})
      const screen = await render(<Router routes={{ "page-1": Page1, "page-2": Page2 }} />)
      await expect.element(screen.getByTestId("page-1")).toBeVisible()
      scrollSpy.mockClear()

      await updateLocationHash("#page-1?a=2")
      expect(scrollSpy).not.toHaveBeenCalled()

      await updateLocationHash("#page-2")
      await expect.element(screen.getByTestId("page-2")).toBeVisible()
      expect(scrollSpy).toHaveBeenCalledTimes(1)
      expect(scrollSpy).toHaveBeenCalledWith(0, 0)
    })
  })

  describe("slash normalization", () => {
    afterAll(async () => {
      await updateLocationHash("")
    })

    const routes = { "": RootView, "page-1": Page1, "sub-dir/page-3": Page3 }

    it("normalizes #/ to empty hash and renders root", async () => {
      await updateLocationHash("#/")
      const screen = await render(<Router routes={routes} />)
      await expect.element(screen.getByTestId("root-view")).toBeVisible()
      expect(window.location.hash).toBe("")
    })

    it("normalizes #/page-1/ to #page-1", async () => {
      await updateLocationHash("#/page-1/")
      const screen = await render(<Router routes={routes} />)
      await expect.element(screen.getByTestId("page-1")).toBeVisible()
      expect(window.location.hash).toBe("#page-1")
    })

    it("normalizes #///sub-dir///page-3//// to #sub-dir/page-3", async () => {
      await updateLocationHash("#///sub-dir///page-3////")
      const screen = await render(<Router routes={routes} />)
      await expect.element(screen.getByTestId("page-3")).toBeVisible()
      expect(window.location.hash).toBe("#sub-dir/page-3")
    })
  })
})
