import type { ReactNode } from "react"

import { ArrowUpRightIcon } from "#src/components/icons/icons"

import { PhasePage, Shot, Tag } from "./DevPage"
import { FunctionViewerAlpha } from "./FunctionViewerAlpha/FunctionViewerAlpha"
import { concept, progression } from "./phases"

import style from "./DevPages.module.css"

const still = (file: string) => progression(`01-concept/${file}`)
const fontLab = (path: string) => progression(`02-fonts/${path}`)
const colorLab = (path: string) => progression(`03-colors/${path}`)

const colorLabPage = (name: string) =>
  colorLab(`lab/colors/labs/mathviz-${name.toLowerCase().replaceAll(" ", "-")}.html`)

const lightConceptShots = [
  {
    image: "01-light-overview.jpg",
    alt: "A light math app with a list of equations beside a graph",
    title: "The whole screen",
    text: "White cards on warm paper, with equations on the left and the graph on the right.",
  },
  {
    image: "02-light-tangent-detail.jpg",
    alt: "A light math app working out a slope step by step beside a zoomed-in graph",
    title: "A close-up of one point",
    text: "Step-by-step slope readout beside a zoomed-in view of the tangent at P(2, 4).",
  },
  {
    image: "03-light-shapes-points.jpg",
    alt: "A light math app with a curve, a circle and a triangle on a graph",
    title: "Shapes and points",
    text: "A curve, a circle, and a triangle listed in distinct series colors under a top bar.",
  },
] as const

const darkConceptShots = [
  {
    image: "04-dark-overview.jpg",
    alt: "A dark math app in glowing cyan, with panels around a graph",
    title: "The whole screen",
    text: "Glowing cyan curves on dark surfaces, with instrument panels for equations and points.",
  },
  {
    image: "05-dark-tangent-detail.jpg",
    alt: "A dark math app with a glowing curve and an orange line touching it",
    title: "A close-up of one point",
    text: "A bright curve with a warm contrasting tangent line and large numeric readouts.",
  },
  {
    image: "06-dark-shapes-points.jpg",
    alt: "A dark math app with switches beside a graph of shapes and points",
    title: "Shapes and points",
    text: "Toggle controls beside a dark grid with diamond point markers.",
  },
] as const

const fontLabs = [
  {
    title: "Numbers and math · 15 fonts",
    href: fontLab("lab/fonts/galleries/mathviz-numerals.html"),
    text: "Side-by-side comparison on the app's own strings at six sizes with a live size slider.",
  },
  {
    title: "All the fonts · 23 fonts",
    href: fontLab("lab/fonts/gallery.html"),
    text: "Wider font mix with editable sample text across display, UI, and monospace faces.",
  },
  {
    title: "One page per font · 32 pages",
    href: fontLab("lab/fonts/labs/index.html"),
    text: "Individual specimen pages checking weights, numerals, and math symbols.",
  },
] as const

const themes = [
  {
    name: "Educational Warm",
    scheme: "light",
    image: "math-viz-v2/01-light-educational-warm.png",
    note: undefined,
  },
  {
    name: "Clean Teal",
    scheme: "light",
    image: "math-viz-v2/02-light-clean-teal.png",
    note: undefined,
  },
  {
    name: "Sage Editorial",
    scheme: "light",
    image: "math-viz-v2/03-light-sage-editorial.png",
    note: undefined,
  },
  {
    name: "Electric Cyan",
    scheme: "dark",
    image: "math-viz-v2/04-dark-electric-cyan.png",
    note: undefined,
  },
  {
    name: "Midnight Violet",
    scheme: "dark",
    image: "math-viz-v2/05-dark-midnight-violet.png",
    note: undefined,
  },
  {
    name: "Arctic Ice",
    scheme: "dark",
    image: "math-viz-v3/01-arctic-ice.png",
    note: "Replaced Carbon Amber so the dark set keeps one calm icy theme alongside two neon ones.",
  },
] as const

const colorLabs = [
  {
    title: "MathViz themes · 6 themes",
    href: colorLab("lab/colors/galleries/math-viz.html"),
    text: "All six themes on the same calculus screen with contrast scores for every text pair.",
  },
  {
    title: "Series colors · 6 themes × 12",
    href: colorLab("lab/colors/galleries/math-viz-ordinals.html"),
    text: "Twelve distinguishable plot colors per theme, tuned separately for light and dark surfaces.",
  },
  {
    title: "General color sets · 10 palettes",
    href: colorLab("lab/colors/galleries/gallery.html"),
    text: "The ten base palettes that seeded the MathViz themes.",
  },
  {
    title: "Per-palette labs · 17 pages",
    href: colorLab("lab/colors/labs/index.html"),
    text: "Full token breakdowns for every set, including the retired Carbon Amber theme.",
  },
] as const

type FontPickProps = {
  job: string
  name: string
  font: string
  sample: ReactNode
  why: string
  page: string
}

const FontPick = ({ job, name, font, sample, why, page }: FontPickProps) => {
  return (
    <div className={style.pick}>
      <span className={style.label}>{job}</span>
      <b className={style.caption_title}>{name}</b>
      <div className={style.sample} style={{ fontFamily: font }}>
        {sample}
      </div>
      <p className={style.why}>{why}</p>
      <a href={fontLab(`lab/fonts/labs/${page}.html`)}>See its test page</a>
    </div>
  )
}

const LabLinkCard = ({ title, href, text }: { title: string; href: string; text: string }) => {
  return (
    <a href={href} className={style.lab_card}>
      <span className={style.lab_card_title}>
        {title}
        <ArrowUpRightIcon />
      </span>
      <span className={style.lab_card_body}>{text}</span>
    </a>
  )
}

export const ConceptPhase = () => {
  return (
    <PhasePage
      phase={concept}
      lede="I set out to build a math demo with many synchronized interactive elements that stay fluid and responsive with no jank. Step 1 established the visual direction, locked down fonts and contrast-checked themes, and validated the core drag and scrub interactions in a live React prototype before moving into Figma."
    >
      <h2 className={style.heading}>Concept art</h2>
      <p className={style.sub}>
        A UX agent drove an image model to generate galleries of concept art, and I picked six images (three
        light, three dark) as the visual direction. Each scheme shows the same three screens: an overview of y
        = x² with a tangent at P(2, 4), a tangent close-up, and a shapes view. The model drew the plots rather
        than computing them, so the images set the look rather than the math. Click any image for full size.
      </p>
      <h3 className={style.subheading}>Light</h3>
      <div className={style.grid}>
        {lightConceptShots.map((shot) => (
          <Shot key={shot.image} image={still(shot.image)} alt={shot.alt} title={shot.title}>
            {shot.text}
          </Shot>
        ))}
      </div>
      <h3 className={style.subheading}>Dark</h3>
      <div className={style.grid}>
        {darkConceptShots.map((shot) => (
          <Shot key={shot.image} image={still(shot.image)} alt={shot.alt} title={shot.title}>
            {shot.text}
          </Shot>
        ))}
      </div>

      <h2 className={style.heading}>Typography</h2>
      <p className={style.sub}>
        A math interface is mostly numbers and formulas, so characters have to keep look-alikes apart (0 and
        O; 1, l and I) and digits must hold their width as values scrub. An AI agent built test pages setting
        15 candidate fonts in the app's own strings at 12 to 72 px. Three fonts made the cut, each with one
        job.
      </p>
      <div className={style.grid}>
        <FontPick
          job="Words and buttons"
          name="Work Sans"
          font="var(--font-sans)"
          sample={
            <>
              Function Viewer · <span style={{ fontWeight: 600 }}>Reset all</span>
            </>
          }
          why="Clean and legible at small UI sizes with calm numerals."
          page="work-sans"
        />
        <FontPick
          job="Numbers"
          name="Roboto Mono"
          font="var(--font-mono)"
          sample="X: 2.00 Y: 4.00 · 0O 1lI"
          why="Fixed-width digits keep readouts steady as values change."
          page="roboto-mono"
        />
        <FontPick
          job="Math"
          name="STIX Two Text"
          font="var(--font-serif)"
          sample={
            <>
              <i>f</i>(<i>x</i>) = 2(<i>x</i> − 2)² + 1
            </>
          }
          why="Dedicated math glyphs (∫, √, ²) reserved for equations, never axis labels."
          page="stix-two-text"
        />
      </div>
      <h3 className={style.subheading}>Font test labs</h3>
      <div className={style.lab_grid}>
        {fontLabs.map((item) => (
          <LabLinkCard key={item.href} title={item.title} href={item.href} text={item.text} />
        ))}
      </div>

      <h2 className={style.heading}>Color themes</h2>
      <p className={style.sub}>
        An AI agent generated complete UI token sets with automated contrast checks and rendered them on the
        same calculus screen. Six themes ship in the app (three light, three dark), each with 12 distinct
        series colors for multi-curve graphs. Click any screen for full size, or open its contrast test page.
      </p>
      <div className={style.grid}>
        {themes.map((theme) => (
          <Shot
            key={theme.name}
            image={colorLab(`lab/media/galleries/${theme.image}`)}
            alt={`The ${theme.name} theme`}
            title={
              <>
                {theme.name} <Tag>{theme.scheme}</Tag>
              </>
            }
          >
            {theme.note !== undefined ? `${theme.note} ` : null}
            <a href={colorLabPage(theme.name)}>See its test page</a>
          </Shot>
        ))}
      </div>
      <h3 className={style.subheading}>Color test labs</h3>
      <div className={style.lab_grid}>
        {colorLabs.map((item) => (
          <LabLinkCard key={item.href} title={item.title} href={item.href} text={item.text} />
        ))}
      </div>

      <h2 className={style.heading}>Interactive prototype</h2>
      <p className={style.sub}>
        With fonts converted and CSS theme variables generated, I scaffolded a Vite and React app to prototype
        behaviors that are hard to describe in Markdown: how a scrub strip feels under drag and wheel input,
        how the Cartesian plane pans and zooms with inertia, and how a second point tracks the pointer along
        the curve. This live prototype and the concept art became the direct input for the Figma design phase.
      </p>
      <figure className={`${style.feature} ${style.shot}`}>
        <div className={style.prototype}>
          <FunctionViewerAlpha />
        </div>
        <figcaption className={style.caption}>
          <b className={style.caption_title}>The first prototype</b>
          Pick a function, scrub the transform strips in the sidebar, drag the plane to pan, scroll to zoom,
          and hover the curve to inspect a second point.
        </figcaption>
      </figure>
    </PhasePage>
  )
}
