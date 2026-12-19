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

export const phases: readonly Phase[] = [concept, figma]
