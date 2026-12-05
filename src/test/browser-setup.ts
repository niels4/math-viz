import "vitest-browser-react"
import { expect } from "vitest"

import { defaultElementLocatorTimeout } from "./includes.tsx"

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

const baseExpectElement = expect.element.bind(expect)
expect.element = ((
  target: Parameters<typeof expect.element>[0],
  options?: Parameters<typeof expect.element>[1],
) =>
  baseExpectElement(target, {
    timeout: defaultElementLocatorTimeout,
    ...options,
  })) as typeof expect.element
