import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { basename, join } from "node:path"

import { beforeAll, describe, expect, it } from "vitest"

import { generateRoutes, isValidRoute } from "./generateRoutes.ts"

const testDir = join(process.cwd(), ".local", "test", "generate-routes")

const createFixturePaths = (testName: string) => ({
  pagesDir: join(testDir, `pages-${testName}`),
  outputFile: join(testDir, `output-${testName}.tsx`),
})

describe("generateRoutes", () => {
  beforeAll(async () => {
    await rm(testDir, { recursive: true, force: true })
    await mkdir(testDir, { recursive: true })
  })

  describe("isValidRoute", () => {
    it.each(["a", "0", "9", "hello-there", "some-2-valid-a-route-7"])(
      "accepts valid route segment %s",
      (route) => {
        expect(isValidRoute(route)).toBe(true)
      },
    )

    it.each([
      "-",
      "hello-",
      "-hello",
      "some--route",
      "A",
      "sOme-route",
      "some_route",
      "_",
      "some-route.js",
      "_index",
      "_root",
      "_not_found",
      "readme.md",
    ])("rejects invalid route segment %s", (route) => {
      expect(isValidRoute(route)).toBe(false)
    })
  })

  it("produces an empty routes map for an empty directory", async () => {
    const { pagesDir, outputFile } = createFixturePaths("empty")
    await mkdir(pagesDir)
    await generateRoutes(pagesDir, outputFile)
    const result = (await import(outputFile)).default
    expect(result).toEqual({})
  })

  it("maps _root to empty string and keeps _not_found", async () => {
    const { pagesDir, outputFile } = createFixturePaths("with-root")
    await mkdir(pagesDir)
    await writeFile(join(pagesDir, "_root.page.tsx"), 'export default "root page"')
    await writeFile(join(pagesDir, "_not_found.page.tsx"), 'export default "not found page"')
    await generateRoutes(pagesDir, outputFile, `./${basename(pagesDir)}/`)
    const result = (await import(outputFile)).default
    expect(result).toEqual({ "": "root page", _not_found: "not found page" })
  })

  it("collects pages inside valid subdirectories and ignores invalid subdirectories", async () => {
    const { pagesDir, outputFile } = createFixturePaths("typical")
    const subdir = join(pagesDir, "subdir")
    const invalidSubdir = join(pagesDir, "Invalid_Dir")
    await mkdir(subdir, { recursive: true })
    await mkdir(invalidSubdir, { recursive: true })
    await writeFile(join(pagesDir, "_root.page.tsx"), 'export default "root page"')
    await writeFile(join(pagesDir, "_not_found.page.tsx"), 'export default "not found page"')
    await writeFile(join(pagesDir, "page-1.page.tsx"), 'export default "page 1"')
    await writeFile(join(subdir, "page-2.page.tsx"), 'export default "page 2"')
    await writeFile(join(invalidSubdir, "ignored.page.tsx"), 'export default "ignored"')

    await generateRoutes(pagesDir, outputFile, `./${basename(pagesDir)}/`)
    const result = (await import(outputFile)).default
    expect(result).toEqual({
      "": "root page",
      _not_found: "not found page",
      "page-1": "page 1",
      "subdir/page-2": "page 2",
    })
  })

  it("sorts collected routes deterministically", async () => {
    const { pagesDir, outputFile } = createFixturePaths("sorted")
    await mkdir(pagesDir)
    await writeFile(join(pagesDir, "zeta.page.tsx"), 'export default "zeta"')
    await writeFile(join(pagesDir, "alpha.page.tsx"), 'export default "alpha"')
    await writeFile(join(pagesDir, "_root.page.tsx"), 'export default "root"')
    await generateRoutes(pagesDir, outputFile, `./${basename(pagesDir)}/`)
    const outputText = await readFile(outputFile, "utf8")
    const rootIdx = outputText.indexOf('"":')
    const alphaIdx = outputText.indexOf('"alpha":')
    const zetaIdx = outputText.indexOf('"zeta":')
    expect(rootIdx).toBeGreaterThan(-1)
    expect(alphaIdx).toBeGreaterThan(rootIdx)
    expect(zetaIdx).toBeGreaterThan(alphaIdx)
  })

  it("throws on an invalid page file name at root", async () => {
    const { pagesDir, outputFile } = createFixturePaths("invalid-base")
    await mkdir(pagesDir)
    await writeFile(join(pagesDir, "Bad-file.page.tsx"), 'export default "bad file"')
    await expect(generateRoutes(pagesDir, outputFile, `./${basename(pagesDir)}/`)).rejects.toThrow()
  })

  it("throws on an invalid page file name in a subdirectory", async () => {
    const { pagesDir, outputFile } = createFixturePaths("invalid-subdir")
    const subdir = join(pagesDir, "subdir")
    await mkdir(subdir, { recursive: true })
    await writeFile(join(subdir, "Bad-file.page.tsx"), 'export default "bad file"')
    await expect(generateRoutes(pagesDir, outputFile, `./${basename(pagesDir)}/`)).rejects.toThrow()
  })

  it("throws when _root.page.tsx appears inside a subdirectory", async () => {
    const { pagesDir, outputFile } = createFixturePaths("invalid-subdir-root")
    const subdir = join(pagesDir, "subdir")
    await mkdir(subdir, { recursive: true })
    await writeFile(join(subdir, "_root.page.tsx"), 'export default "root page"')
    await expect(generateRoutes(pagesDir, outputFile, `./${basename(pagesDir)}/`)).rejects.toThrow()
  })

  it("throws when _not_found.page.tsx appears inside a subdirectory", async () => {
    const { pagesDir, outputFile } = createFixturePaths("invalid-subdir-not-found")
    const subdir = join(pagesDir, "subdir")
    await mkdir(subdir, { recursive: true })
    await writeFile(join(subdir, "_not_found.page.tsx"), 'export default "not found page"')
    await expect(generateRoutes(pagesDir, outputFile, `./${basename(pagesDir)}/`)).rejects.toThrow()
  })
})
