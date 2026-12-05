import { act as reactAct, type ReactNode } from "react"
import type { RenderHookOptions, RenderHookResult, RenderOptions, RenderResult } from "vitest-browser-react"
import type { Locator } from "vitest/browser"

export const defaultElementLocatorTimeout = 1000

export const isBrowser = (): boolean =>
  typeof window !== "undefined" && typeof navigator !== "undefined" && !navigator.userAgent.includes("jsdom")

export const updateLocationHash = async (hash: string): Promise<void> => {
  const target = hash === "" || hash === "#" ? "" : hash.startsWith("#") ? hash : `#${hash}`
  if (window.location.hash === target) {
    return
  }
  await new Promise<void>((resolve) => {
    let settled = false
    const done = () => {
      if (settled) {
        return
      }
      settled = true
      window.removeEventListener("hashchange", done)
      resolve()
    }
    window.addEventListener("hashchange", done, { once: true })
    window.location.hash = target
    setTimeout(
      () => {
        if (!settled) {
          if (!isBrowser()) {
            window.dispatchEvent(new HashChangeEvent("hashchange"))
          }
          done()
        }
      },
      isBrowser() ? 50 : 0,
    )
  })
}

export const toElement = (target: Element | Locator): HTMLElement | SVGElement => {
  if ("element" in target && typeof target.element === "function") {
    return target.element()
  }
  return target as HTMLElement | SVGElement
}

export const selectionMayStart = (element: Element): boolean => {
  const event = new Event("selectstart", { bubbles: true, cancelable: true })
  return element.dispatchEvent(event)
}

export type RenderSetupHandlers = {
  render: (ui: ReactNode, options?: RenderOptions) => Promise<RenderResult>
  renderHook: <Props, Result>(
    callback: (props?: Props) => Result,
    options?: RenderHookOptions<Props>,
  ) => Promise<RenderHookResult<Result, Props>>
  act?: (callback: () => void | Promise<void>) => Promise<void>
}

let customHandlers: RenderSetupHandlers | undefined

export const _renderSetup = (handlers: RenderSetupHandlers): void => {
  customHandlers = handlers
}

export const act = async (callback: () => void | Promise<void>): Promise<void> => {
  if (customHandlers?.act) {
    await customHandlers.act(callback)
    return
  }
  const g = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean | undefined }
  const prev = g.IS_REACT_ACT_ENVIRONMENT
  g.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await reactAct(callback)
  } finally {
    g.IS_REACT_ACT_ENVIRONMENT = prev
  }
}

export const render = async (ui: ReactNode, options?: RenderOptions): Promise<RenderResult> => {
  if (customHandlers) {
    return customHandlers.render(ui, options)
  }
  const { page } = await import("vitest/browser")
  return page.render(ui, options)
}

export const renderHook = async <Props, Result>(
  callback: (props?: Props) => Result,
  options?: RenderHookOptions<Props>,
): Promise<RenderHookResult<Result, Props>> => {
  if (customHandlers) {
    return customHandlers.renderHook(callback, options)
  }
  const { page } = await import("vitest/browser")
  return page.renderHook(callback, options)
}
