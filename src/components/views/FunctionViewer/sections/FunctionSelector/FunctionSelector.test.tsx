import { afterEach, describe, expect, it } from "vitest"

import { isBrowser, render, toElement, updateLocationHash } from "#test"

import { FunctionSelector } from "./FunctionSelector"

afterEach(async () => {
  await updateLocationHash("")
})

describe("the function picker", () => {
  it.runIf(isBrowser())("shows a pointing hand over every function button", async () => {
    const screen = await render(<FunctionSelector />)
    await expect.element(screen.getByRole("radio", { name: "sin x" })).toBeInTheDocument()

    for (const name of ["x", "x²", "x³", "sin x"]) {
      const button = toElement(screen.getByRole("radio", { name, exact: true }))
      const label = button.parentElement
      expect(getComputedStyle(button).cursor).toBe("pointer")
      expect(label === null ? null : getComputedStyle(label).cursor).toBe("pointer")
    }
  })
})
