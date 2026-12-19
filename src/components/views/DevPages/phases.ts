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

export const phases: readonly Phase[] = [concept]
