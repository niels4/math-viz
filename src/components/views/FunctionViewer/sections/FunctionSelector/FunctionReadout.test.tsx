import { getDefaultStore } from "jotai"
import { afterEach, describe, expect, it } from "vitest"

import { appThemeClasses } from "#src/state/useAppTheme.ts"
import { act, isBrowser, render, toElement } from "#test"

import { FunctionViewerParamsProvider } from "../../state/FunctionViewerParamsProvider"
import { createLocalFunctionViewerParams, type InitialFunctionViewerValues } from "../../state/paramsContext"
import { focusAtom, hoverAtom, scrubModeAtoms } from "../../state/state"
import { FunctionReadout } from "./FunctionReadout"

import styleVars from "#src/style/style_vars.module.css"
import sectionStyle from "../section.module.css"

const spoken = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? ""
  }
  if (node instanceof Element && node.getAttribute("aria-hidden") === "true") {
    return ""
  }
  return Array.from(node.childNodes).map(spoken).join("")
}

const renderReadout = async (
  initial?: InitialFunctionViewerValues,
  opts?: { width?: number; mobile?: boolean },
) => {
  const width = opts?.width ?? 360
  const classes = [appThemeClasses["arctic-ice"], styleVars.style_vars]
  if (opts?.mobile) {
    classes.push("mobile")
  }
  return render(
    <FunctionViewerParamsProvider initial={initial}>
      <div className={classes.join(" ")} style={{ width: `${width}px` }}>
        <div className={sectionStyle.section} data-testid="card">
          <legend className={sectionStyle.section_title}>Function</legend>
          <FunctionReadout />
        </div>
      </div>
    </FunctionViewerParamsProvider>,
  )
}

afterEach(() => {
  const store = getDefaultStore()
  store.set(hoverAtom, ["a"], false)
  store.set(hoverAtom, ["b"], false)
  store.set(hoverAtom, ["h"], false)
  store.set(hoverAtom, ["k"], false)
  store.set(focusAtom, ["a"], false)
  store.set(focusAtom, ["b"], false)
  store.set(focusAtom, ["h"], false)
  store.set(focusAtom, ["k"], false)
  store.set(scrubModeAtoms.a, null)
  store.set(scrubModeAtoms.b, null)
  store.set(scrubModeAtoms.h, null)
  store.set(scrubModeAtoms.k, null)
})

describe("FunctionReadout", () => {
  it.each<{
    label: string
    params: InitialFunctionViewerValues
    expectedValue: string
    expectedForm: string
  }>([
    {
      label: "default x3",
      params: {},
      expectedValue: "f(x) = x³",
      expectedForm: "Form: f(x) = a((x − h)/b)³ + k",
    },
    {
      label: "func=x1",
      params: { func: "x1" },
      expectedValue: "f(x) = x",
      expectedForm: "Form: f(x) = a((x − h)/b) + k",
    },
    {
      label: "func=x2",
      params: { func: "x2" },
      expectedValue: "f(x) = x²",
      expectedForm: "Form: f(x) = a((x − h)/b)² + k",
    },
    {
      label: "func=sinx",
      params: { func: "sinx" },
      expectedValue: "f(x) = sin(x)",
      expectedForm: "Form: f(x) = a sin((x − h)/b) + k",
    },
    {
      label: "func=x2, a=-1.5, h=-2, k=0.75",
      params: { func: "x2", a: -1.5, h: -2, k: 0.75 },
      expectedValue: "f(x) = −1.50(x + 2.00)² + 0.75",
      expectedForm: "Form: f(x) = a((x − h)/b)² + k",
    },
    {
      label: "func=x3, k=-1",
      params: { func: "x3", k: -1 },
      expectedValue: "f(x) = x³ − 1.00",
      expectedForm: "Form: f(x) = a((x − h)/b)³ + k",
    },
    {
      label: "func=x1, a=3",
      params: { func: "x1", a: 3 },
      expectedValue: "f(x) = 3.00x",
      expectedForm: "Form: f(x) = a((x − h)/b) + k",
    },
    {
      label: "func=x1, a=3, h=1",
      params: { func: "x1", a: 3, h: 1 },
      expectedValue: "f(x) = 3.00(x − 1.00)",
      expectedForm: "Form: f(x) = a((x − h)/b) + k",
    },
    {
      label: "func=x1, b=2",
      params: { func: "x1", b: 2 },
      expectedValue: "f(x) = x/2.00",
      expectedForm: "Form: f(x) = a((x − h)/b) + k",
    },
    {
      label: "func=sinx, a=2, b=0.5, h=1, k=-1",
      params: { func: "sinx", a: 2, b: 0.5, h: 1, k: -1 },
      expectedValue: "f(x) = 2.00 sin((x − 1.00)/0.50) − 1.00",
      expectedForm: "Form: f(x) = a sin((x − h)/b) + k",
    },
    {
      label: "func=x1, b=2, h=1",
      params: { func: "x1", b: 2, h: 1 },
      expectedValue: "f(x) = (x − 1.00)/2.00",
      expectedForm: "Form: f(x) = a((x − h)/b) + k",
    },
    {
      label: "func=x1, a=-1, b=-1",
      params: { func: "x1", a: -1, b: -1 },
      expectedValue: "f(x) = −1.00(x/−1.00)",
      expectedForm: "Form: f(x) = a((x − h)/b) + k",
    },
    {
      label: "func=x2, a=-1, b=-1, h=-1, k=2",
      params: { func: "x2", a: -1, b: -1, h: -1, k: 2 },
      expectedValue: "f(x) = −1.00((x + 1.00)/−1.00)² + 2.00",
      expectedForm: "Form: f(x) = a((x − h)/b)² + k",
    },
    {
      label: "func=x3, a=-0.004, h=0.001, k=-0.004",
      params: { func: "x3", a: -0.004, h: 0.001, k: -0.004 },
      expectedValue: "f(x) = 0.00(x − 0.00)³ − 0.00",
      expectedForm: "Form: f(x) = a((x − h)/b)³ + k",
    },
    {
      label: "func=x3, h=-0.004",
      params: { func: "x3", h: -0.004 },
      expectedValue: "f(x) = (x + 0.00)³",
      expectedForm: "Form: f(x) = a((x − h)/b)³ + k",
    },
    {
      label: "func=sinx, a=2",
      params: { func: "sinx", a: 2 },
      expectedValue: "f(x) = 2.00 sin(x)",
      expectedForm: "Form: f(x) = a sin((x − h)/b) + k",
    },
    {
      label: "func=x2, b=2",
      params: { func: "x2", b: 2 },
      expectedValue: "f(x) = (x/2.00)²",
      expectedForm: "Form: f(x) = a((x − h)/b)² + k",
    },
    {
      label: "func=x3, h=1",
      params: { func: "x3", h: 1 },
      expectedValue: "f(x) = (x − 1.00)³",
      expectedForm: "Form: f(x) = a((x − h)/b)³ + k",
    },
    {
      label: "func=x1, h=1",
      params: { func: "x1", h: 1 },
      expectedValue: "f(x) = x − 1.00",
      expectedForm: "Form: f(x) = a((x − h)/b) + k",
    },
    {
      label: "func=x2, k=1",
      params: { func: "x2", k: 1 },
      expectedValue: "f(x) = x² + 1.00",
      expectedForm: "Form: f(x) = a((x − h)/b)² + k",
    },
  ])("formats $label", async ({ params, expectedValue, expectedForm }) => {
    const screen = await renderReadout(params)
    const readout = toElement(screen.getByTestId("function-readout"))
    const form = toElement(screen.getByTestId("function-form"))

    expect(spoken(readout)).toBe(expectedValue)
    expect(spoken(form)).toBe(expectedForm)
  })

  it("renders a silent readout without live regions for screen readers", async () => {
    const screen = await renderReadout({ func: "x1", a: 2 })
    const readout = toElement(screen.getByTestId("function-readout"))
    const form = toElement(screen.getByTestId("function-form"))

    expect(spoken(readout)).toBe("f(x) = 2.00x")
    expect(readout.tagName).toBe("DIV")
    expect(form.tagName).toBe("P")
    expect(readout.closest("output, [role='status'], [aria-live]")).toBeNull()
    expect(form.closest("output, [role='status'], [aria-live]")).toBeNull()
  })

  it("lights matching terms in both lines on pointer hover, focus, and scrub", async () => {
    const screen = await renderReadout({ func: "x2", a: 2, b: 2, h: 1, k: -3 })
    const readout = toElement(screen.getByTestId("function-readout"))
    const form = toElement(screen.getByTestId("function-form"))

    expect(spoken(readout)).toBe("f(x) = 2.00((x − 1.00)/2.00)² − 3.00")

    for (const param of ["a", "b", "h", "k"] as const) {
      const valueTerm = readout.querySelector(`[data-param="${param}"]`)
      const formTerm = form.querySelector(`[data-param="${param}"]`)
      if (!(valueTerm instanceof HTMLElement) || !(formTerm instanceof HTMLElement)) {
        throw new Error(`Missing term for ${param}`)
      }

      const PointerCtor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent

      await act(async () => {
        valueTerm.dispatchEvent(new PointerCtor("pointerover", { bubbles: true }))
      })
      expect(valueTerm).toHaveAttribute("data-lit")
      expect(formTerm).toHaveAttribute("data-lit")

      await act(async () => {
        valueTerm.dispatchEvent(
          new PointerCtor("pointerout", { bubbles: true, relatedTarget: document.body }),
        )
      })
      expect(valueTerm).not.toHaveAttribute("data-lit")
      expect(formTerm).not.toHaveAttribute("data-lit")

      const store = getDefaultStore()
      await act(async () => {
        store.set(focusAtom, [param], true)
      })
      expect(valueTerm).toHaveAttribute("data-lit")
      expect(formTerm).toHaveAttribute("data-lit")

      await act(async () => {
        store.set(focusAtom, [param], false)
      })
      expect(valueTerm).not.toHaveAttribute("data-lit")
      expect(formTerm).not.toHaveAttribute("data-lit")

      await act(async () => {
        store.set(scrubModeAtoms[param], "coarse")
      })
      expect(valueTerm).toHaveAttribute("data-lit")
      expect(formTerm).toHaveAttribute("data-lit")

      await act(async () => {
        store.set(scrubModeAtoms[param], null)
      })
      expect(valueTerm).not.toHaveAttribute("data-lit")
      expect(formTerm).not.toHaveAttribute("data-lit")
    }
  })

  it.runIf(isBrowser())("keeps readout height constant when b changes between 1 and 2", async () => {
    const params = createLocalFunctionViewerParams({ func: "x2", a: 2, b: 1, h: 1, k: -3 })
    const screen = await render(
      <FunctionViewerParamsProvider params={params}>
        <div
          className={`${appThemeClasses["arctic-ice"]} ${styleVars.style_vars}`}
          style={{ width: "360px" }}
        >
          <div className={sectionStyle.section} data-testid="card">
            <legend className={sectionStyle.section_title}>Function</legend>
            <FunctionReadout />
          </div>
        </div>
      </FunctionViewerParamsProvider>,
    )
    const readout = toElement(screen.getByTestId("function-readout"))
    const card = toElement(screen.getByTestId("card"))

    expect(spoken(readout)).toBe("f(x) = 2.00(x − 1.00)² − 3.00")
    const plainReadoutHeight = readout.getBoundingClientRect().height
    const plainCardHeight = card.getBoundingClientRect().height
    expect(plainReadoutHeight).toBeGreaterThanOrEqual(78)

    await act(async () => {
      getDefaultStore().set(params.b.atom, 2)
    })
    expect(spoken(readout)).toBe("f(x) = 2.00((x − 1.00)/2.00)² − 3.00")

    expect(readout.getBoundingClientRect().height).toBe(plainReadoutHeight)
    expect(card.getBoundingClientRect().height).toBe(plainCardHeight)
  })

  it.runIf(isBrowser())("scales wide equations via --fit-scale to fit within the readout", async () => {
    const screen = await renderReadout({ func: "x1", a: 20, b: 30, h: 10, k: 12.5 }, { width: 320 })
    const readout = toElement(screen.getByTestId("function-readout"))
    const line = readout.firstElementChild
    if (!(line instanceof HTMLElement)) {
      throw new Error("Missing readout line")
    }

    expect(spoken(readout)).toBe("f(x) = 20.00((x − 10.00)/30.00) + 12.50")
    await expect
      .poll(() => {
        const scale = Number(line.style.getPropertyValue("--fit-scale"))
        return scale > 0 && scale < 1
      })
      .toBe(true)

    expect(line.getBoundingClientRect().width).toBeLessThanOrEqual(readout.clientWidth)
  })

  it.runIf(isBrowser())("hides the form line when inside .mobile", async () => {
    const screen = await renderReadout({ func: "x2", a: 2, h: 1, k: -3 }, { mobile: true })
    const form = toElement(screen.getByTestId("function-form"))

    await expect.poll(() => getComputedStyle(form).display).toBe("none")
  })
})
