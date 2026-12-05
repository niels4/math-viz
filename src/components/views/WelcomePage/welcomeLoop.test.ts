import { describe, expect, it } from "vitest"

import { loopAt, loopMs, welcomeStill } from "./welcomeLoop"

const frameEndMs = (frame: number): number => ((frame + 1) * 1000) / 24

describe("welcomeLoop", () => {
  it("runs 451 frames at 24 fps and starts on x2 with identity transform", () => {
    expect(loopMs).toBeCloseTo((451 * 1000) / 24, 6)
    expect(loopAt(0)).toEqual({ func: "x2", a: 1, k: 0, b: 1, h: 0 })
  })

  it("produces the eased scrub values mid-step and matches welcomeStill at frame 239", () => {
    expect(loopAt(frameEndMs(43))).toEqual({ func: "x2", a: 1, k: -1.19, b: 1, h: 0 })
    expect(loopAt(frameEndMs(163))).toEqual({ func: "sinx", a: 2.44, k: -1.5, b: 1, h: 1 })
    expect(loopAt(frameEndMs(239))).toEqual(welcomeStill)
    expect(loopAt(frameEndMs(243))).toEqual({ func: "sinx", a: 3, k: 0, b: 1.74, h: 1 })
  })

  it("switches functions on the first frame of switch steps and completes each drag cleanly", () => {
    expect(loopAt((106 * 1000) / 24)).toEqual({ func: "sinx", a: 1, k: -1.5, b: 1, h: 1 })
    expect(loopAt((272 * 1000) / 24)).toEqual({ func: "x3", a: 3, k: 0, b: 2, h: 1 })
    expect(loopAt((350 * 1000) / 24)).toEqual({ func: "x2", a: 3, k: 0, b: 2, h: 0 })
    expect(loopAt((415 * 1000) / 24)).toEqual({ func: "x2", a: 1, k: 0, b: 2, h: 0 })
  })

  it("wraps smoothly back to the starting state after loopMs", () => {
    expect(loopAt(loopMs)).toEqual(loopAt(0))
    expect(loopAt(loopMs + frameEndMs(239))).toEqual(welcomeStill)
  })
})
