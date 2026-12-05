import { describe, expect, it } from "vitest"

import { updateLocationHash } from "#test"

import {
  createFullHash,
  getRouteAndSearchString,
  trimSlashes,
  type RouteAndSearchString,
} from "./router-util.ts"

describe("router-util", () => {
  describe("trimSlashes", () => {
    const cases: [string, string][] = [
      ["", ""],
      ["hello/there", "hello/there"],
      ["/", ""],
      ["//", ""],
      ["///////", ""],
      ["/hello", "hello"],
      ["hello/", "hello"],
      ["/hello/", "hello"],
      ["////hello/////", "hello"],
      ["////hello/there/////", "hello/there"],
      ["////hello//there/////", "hello/there"],
      ["////hello///there/////", "hello/there"],
      ["/////hello//////there/////", "hello/there"],
    ]

    it.each(cases)("trims %s to %s", (route, expected) => {
      expect(trimSlashes(route)).toEqual(expected)
    })
  })

  describe("getRouteAndSearchString", () => {
    const cases: [string, RouteAndSearchString][] = [
      ["", { route: "", search: "" }],
      ["#", { route: "", search: "" }],
      ["#/", { route: "/", search: "" }],
      ["#hello-there", { route: "hello-there", search: "" }],
      ["?search", { route: "", search: "search" }],
      ["#?search", { route: "", search: "search" }],
      ["#sub-dir/page-1?search=hi&param2=val2", { route: "sub-dir/page-1", search: "search=hi&param2=val2" }],
    ]

    it.each(cases)("parses hash %s", async (locationHash, expected) => {
      await updateLocationHash(locationHash)
      expect(getRouteAndSearchString()).toEqual(expected)
    })
  })

  describe("createFullHash", () => {
    const cases: [string, string, string][] = [
      ["", "", ""],
      ["", "param1=hello", "?param1=hello"],
      ["page-1", "", "page-1"],
      ["page-1", "param1=hello", "page-1?param1=hello"],
    ]

    it.each(cases)("joins route %s and search %s as %s", (route, searchString, expected) => {
      expect(createFullHash(route, searchString)).toEqual(expected)
    })
  })
})
