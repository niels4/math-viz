import type { CSSProperties } from "react"

export type Phase = {
  route: string
  name: string
  colour: string
  story: string
  card: { title: string; text: string; image: string }
  cta?: { label: string; href: string } | undefined
}

export const phaseColour = (phase: Phase): CSSProperties => ({ "--phase": phase.colour }) as CSSProperties

export const progression = (path: string): string => `dev/progression/${path}`

export const figmaPage = "https://www.figma.com/design/yj7gdCaBuQw4X2806iUHRc/MathViz?node-id=616-27218&p=f"

export const rustAppPage = "https://niels4.github.io/math-viz-rust/"

export const rustRepoPage = "https://github.com/niels4/math-viz-rust"

export const concept: Phase = {
  route: "dev/concept",
  name: "Concept & Prototype",
  colour: "var(--ordinal-03)",
  story:
    "I started with six concept images to lock in the visual direction, chose three fonts and six contrast-checked color themes with AI-generated test labs, and built a working React prototype for interactions that are hard to specify in Markdown.",
  card: {
    title: "Concept art, tokens, and first prototype",
    text: "Six concept images, three fonts, six color themes, and the first live React prototype.",
    image: progression("01-concept/04-dark-overview.jpg"),
  },
}

export const figma: Phase = {
  route: "dev/figma",
  name: "Figma & Anti-Jank Specs",
  colour: "var(--ordinal-06)",
  story:
    "A UX agent took the concept art and React prototype into Figma for 13 rounds of exploration, merged the best ideas into one visual spec across all six themes, and paired the boards with explicit interaction rules to keep the coded app free of jank.",
  card: {
    title: "Figma designs and anti-jank rules",
    text: "Thirteen rounds in Figma, one merged visual spec across six themes, and concrete rules against UI jank.",
    image: progression("05-figma/recommended/r2-pointer.png"),
  },
  cta: { label: "Open the design in Figma", href: figmaPage },
}

export const webApp: Phase = {
  route: "dev/web-app",
  name: "Gemini Web App",
  colour: "var(--ordinal-02)",
  story:
    "A Gemini coding agent built the React 19, TypeScript 7, and Canvas 2D web app directly from the Figma boards and anti-jank specs, keeping state boundaries clean and verifying pointer motion, color accuracy, and accessibility across three browser engines.",
  card: {
    title: "Building the web app with Gemini",
    text: "Strict TypeScript 7, single-loop Canvas 2D in display-p3, and automated cross-browser anti-jank verification.",
    image: progression("03-web-app/function-viewer-dark.jpg"),
  },
}

export const mobile: Phase = {
  route: "dev/mobile",
  name: "Mobile & Touch",
  colour: "var(--ordinal-05)",
  story:
    "Phone portrait and landscape got their own layouts instead of a cramped desktop sidebar, replacing transform rows with axis-aligned swipe tags directly on the plane, two-finger pinch zoom, and iOS Safari touch guards.",
  card: {
    title: "Phone layouts and touch ergonomics",
    text: "Dedicated portrait and landscape layouts, on-plane swipe tapes, pinch zoom, and iOS Safari guards.",
    image: progression("04-mobile/phone-landscape-dark.jpg"),
  },
}

export const native: Phase = {
  route: "dev/native",
  name: "Native & Multi-Platform",
  colour: "var(--ordinal-07)",
  story:
    "A multi-agent Rust swarm ported the full app from the web spec to Rust and SDL3, shipping native builds for macOS, Windows, Linux, iOS, Android, and WebAssembly from one workspace.",
  card: {
    title: "Porting MathViz to Rust and SDL3",
    text: "One sans-IO Rust workspace targeting macOS, Windows, Linux, WebAssembly, iOS, and Android with antialiased vectors.",
    image: progression("06-native/macos-dark.jpg"),
  },
  cta: { label: "Open the Rust + WASM app", href: rustAppPage },
}

export const phases: readonly Phase[] = [concept, figma, webApp, mobile, native]
