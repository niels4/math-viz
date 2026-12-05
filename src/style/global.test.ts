import "./global.css"
import { describe, expect, it } from "vitest"

import { isBrowser } from "#test"

describe("global stylesheet", () => {
  it.runIf(isBrowser())("enables discrete transitions and keyword interpolation", () => {
    const rootStyle = getComputedStyle(document.documentElement)
    const bodyStyle = getComputedStyle(document.body)

    expect(rootStyle.transitionBehavior).toBe("allow-discrete")
    expect(bodyStyle.transitionBehavior).toBe("allow-discrete")
    expect(rootStyle.boxSizing).toBe("border-box")
    expect(bodyStyle.boxSizing).toBe("border-box")
  })
})
