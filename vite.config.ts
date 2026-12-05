import react from "@vitejs/plugin-react"
import { playwright } from "@vitest/browser-playwright"
import typedCssModules from "unplugin-typed-css-modules/vite"
import wtr from "vite-plugin-websocket-text-relay"
import { defineConfig } from "vitest/config"

const disableWtr = Boolean(process.env["DISABLE_WTR"])

export default defineConfig({
  base: "./",
  build: {
    outDir: "docs",
    emptyOutDir: true,
  },
  plugins: [typedCssModules(), react({ compiler: true }), ...(disableWtr ? [] : [wtr()])],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "browser",
          include: ["src/**/*.test.{ts,tsx}"],
          setupFiles: ["./src/test/browser-setup.ts"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.{ts,tsx}"],
          setupFiles: ["./src/test/jsdom-setup.ts"],
        },
      },
    ],
  },
})
