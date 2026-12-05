import "@testing-library/jest-dom/vitest"
import { queries } from "@testing-library/dom"
import {
  act as tlAct,
  cleanup,
  fireEvent,
  render as tlRender,
  renderHook as tlRenderHook,
} from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, expect } from "vitest"
import type { RenderHookOptions, RenderHookResult, RenderOptions, RenderResult } from "vitest-browser-react"
import type { Locator } from "vitest/browser"

import { _renderSetup, defaultElementLocatorTimeout } from "./includes.tsx"

const capturedPointers = new WeakMap<Element, Set<number>>()

if (typeof Element !== "undefined") {
  Element.prototype.setPointerCapture = function (pointerId: number) {
    let ids = capturedPointers.get(this)
    if (!ids) {
      ids = new Set()
      capturedPointers.set(this, ids)
    }
    ids.add(pointerId)
  }
  Element.prototype.releasePointerCapture = function (pointerId: number) {
    capturedPointers.get(this)?.delete(pointerId)
  }
  Element.prototype.hasPointerCapture = function (pointerId: number) {
    return capturedPointers.get(this)?.has(pointerId) ?? false
  }
}

if (typeof window !== "undefined") {
  window.scrollTo = () => {}

  if (typeof window.matchMedia !== "function") {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: (query: string): MediaQueryList =>
        ({
          matches: false,
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    })
  }
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented) {
    return
  }
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null
  if (!(anchor instanceof HTMLAnchorElement)) {
    return
  }
  const href = anchor.getAttribute("href")
  if (href?.startsWith("#")) {
    window.location.hash = href
  }
})

const createLocator = (queryAll: () => HTMLElement[]): Locator => {
  const resolveSingle = (): HTMLElement | null => {
    const all = queryAll()
    if (all.length > 1) {
      throw new Error(`Found multiple elements (${all.length}) matching locator`)
    }
    return all[0] ?? null
  }

  const getRoot = (): HTMLElement => {
    const el = resolveSingle()
    if (!el) {
      throw new Error("Unable to find element matching locator")
    }
    return el
  }

  const locator = {
    get length() {
      return queryAll().length
    },
    selector: "",
    element: () => getRoot(),
    elements: () => queryAll(),
    query: () => resolveSingle(),
    first: () => createLocator(() => queryAll().slice(0, 1)),
    last: () => createLocator(() => queryAll().slice(-1)),
    nth: (index: number) =>
      createLocator(() => {
        const el = queryAll()[index]
        return el ? [el] : []
      }),
    click: async () => {
      const el = getRoot()
      fireEvent.click(el)
    },
    dblClick: async () => {
      const el = getRoot()
      fireEvent.dblClick(el)
    },
    fill: async (value: string) => {
      const el = getRoot()
      fireEvent.change(el, { target: { value } })
    },
    clear: async () => {
      const el = getRoot()
      fireEvent.change(el, { target: { value: "" } })
    },
    hover: async () => {
      const el = getRoot()
      fireEvent.mouseOver(el)
    },
    unhover: async () => {
      const el = getRoot()
      fireEvent.mouseOut(el)
    },
    ...makeSelectors(() => getRoot()),
  }

  return locator as unknown as Locator
}

function makeSelectors(getRoot: () => HTMLElement) {
  return {
    getByRole: (
      role: Parameters<typeof queries.queryAllByRole>[1],
      options?: Parameters<typeof queries.queryAllByRole>[2],
    ) => createLocator(() => queries.queryAllByRole(getRoot(), role, options)),
    getByLabelText: (
      text: Parameters<typeof queries.queryAllByLabelText>[1],
      options?: Parameters<typeof queries.queryAllByLabelText>[2],
    ) => createLocator(() => queries.queryAllByLabelText(getRoot(), text, options)),
    getByAltText: (
      text: Parameters<typeof queries.queryAllByAltText>[1],
      options?: Parameters<typeof queries.queryAllByAltText>[2],
    ) => createLocator(() => queries.queryAllByAltText(getRoot(), text, options)),
    getByPlaceholder: (
      text: Parameters<typeof queries.queryAllByPlaceholderText>[1],
      options?: Parameters<typeof queries.queryAllByPlaceholderText>[2],
    ) => createLocator(() => queries.queryAllByPlaceholderText(getRoot(), text, options)),
    getByText: (
      text: Parameters<typeof queries.queryAllByText>[1],
      options?: Parameters<typeof queries.queryAllByText>[2],
    ) => createLocator(() => queries.queryAllByText(getRoot(), text, options)),
    getByTitle: (
      text: Parameters<typeof queries.queryAllByTitle>[1],
      options?: Parameters<typeof queries.queryAllByTitle>[2],
    ) => createLocator(() => queries.queryAllByTitle(getRoot(), text, options)),
    getByTestId: (
      id: Parameters<typeof queries.queryAllByTestId>[1],
      options?: Parameters<typeof queries.queryAllByTestId>[2],
    ) => createLocator(() => queries.queryAllByTestId(getRoot(), id, options)),
  }
}

const wrapRenderResult = (res: ReturnType<typeof tlRender>): RenderResult => {
  const baseElement = res.baseElement
  return {
    container: res.container,
    baseElement,
    locator: createLocator(() => [res.container]),
    debug: res.debug,
    unmount: async () => {
      res.unmount()
    },
    rerender: async (ui: ReactNode) => {
      res.rerender(ui)
    },
    asFragment: res.asFragment,
    ...makeSelectors(() => baseElement),
  } as unknown as RenderResult
}

_renderSetup({
  render: async (ui: ReactNode, options?: RenderOptions) => wrapRenderResult(tlRender(ui, options)),
  renderHook: async <Props, Result>(
    callback: (props?: Props) => Result,
    options?: RenderHookOptions<Props>,
  ) => {
    const res = tlRenderHook(callback as (props: Props) => Result, options)
    return {
      result: res.result,
      rerender: async (props?: Props) => {
        res.rerender(props as Props)
      },
      unmount: async () => {
        res.unmount()
      },
      act: async (cb: () => void | Promise<void>) => {
        await tlAct(cb)
      },
    } as unknown as RenderHookResult<Result, Props>
  },
  act: async (cb: () => void | Promise<void>) => {
    await tlAct(cb)
  },
})

expect.element = ((target: unknown, options?: { timeout?: number; interval?: number }) => {
  const resolve = () => {
    if (target && typeof target === "object" && "query" in target && typeof target.query === "function") {
      return (target as { query: () => Element | null }).query()
    }
    return target as Element | null
  }
  return expect.poll(resolve, {
    timeout: defaultElementLocatorTimeout,
    ...options,
  })
}) as typeof expect.element

afterEach(() => {
  cleanup()
})
