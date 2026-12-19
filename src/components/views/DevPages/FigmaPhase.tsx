import { CtaLink, PhasePage, Shot, Tag } from "./DevPage"
import { figma, figmaPage, progression } from "./phases"

import style from "./DevPages.module.css"

const art = (path: string) => progression(`05-figma/${path}`)

const antiJankRules = [
  {
    area: "Layout stability",
    title: "Fixed readout height",
    text: "Reserve vertical room for stacked fractions in the equation readout so changing b keeps the controls underneath completely still.",
  },
  {
    area: "Numeric stability",
    title: "Two-decimal tabular formatting",
    text: "Format live coordinates and readouts with fixed-width digits, Unicode minus (−), and 0.00 for −0 so decimal points stay locked while scrubbing.",
  },
  {
    area: "Pointer arbitration",
    title: "One owner for handles and panning",
    text: "Route curve handles, point markers, and plane panning through one hit-test and capture loop so dragging a handle never pans the plane underneath and highlights clear on leave.",
  },
  {
    area: "Release velocity",
    title: "80 ms motion window for flicks",
    text: "Measure pan inertia from the last 80 ms of pointer travel so pausing and letting go with a 1 px twitch stops cleanly instead of gliding.",
  },
  {
    area: "Deterministic labels",
    title: "Fixed placement, never dodging",
    text: "Compute label and marker positions directly from coordinates and settle overlaps by draw order so callouts never jitter across frames.",
  },
  {
    area: "Motion & speech",
    title: "Single rAF state loop, quiet live regions",
    text: "Drive springs and draw-on curves from React state each frame so canvas and DOM stay synchronized, and keep screen readers from announcing every scrub tick.",
  },
] as const

const recommended = [
  {
    image: "r1-first-visit.png",
    alt: "A tour card beside the graph, reading: This is a function",
    title: "The first visit",
    text: "The curve draws itself, then a three-step tour starts. Each step advances as soon as you perform the interaction.",
  },
  {
    image: "r2-pointer.png",
    alt: "A parabola with two labeled points, P pinned and Q under the pointer",
    title: "Pointing at the curve",
    text: "Q tracks the pointer with dashed guides to both axes while P stays pinned. Each point keeps its own name, shape, and color across the panel and plane.",
  },
  {
    image: "r3-transforms-set.png",
    alt: "A transformed parabola beside a dashed copy of the original",
    title: "Transforms set",
    text: "a, h, and k are active while b stays at default. A dashed copy of the base curve shows exactly what changed.",
  },
  {
    image: "r5-dragging-k.png",
    alt: "The k ruler lit up, and an arrow on the plane showing the curve moving up",
    title: "Dragging k",
    text: "The k ruler, its badge, and its term in the equation light up together while the plane draws the shift. P keeps its x and moves vertically by k.",
  },
  {
    image: "r7-explaining-a.png",
    alt: "A popover explaining the vertical scale, with a small before and after graph",
    title: "Explaining a",
    text: "Resting on a transform badge opens an explainer card with one sentence, a before-and-after diagram, its place in the equation, and its gestures.",
  },
  {
    image: "r9-720p-dock.png",
    alt: "A wide graph with the controls in a row underneath",
    title: "A smaller window",
    text: "Below 860 px of viewport height, the sidebar becomes a bottom dock under a full-width plane in the same order: function, transform, points.",
  },
] as const

const rounds = [
  {
    image: "fv01-scrubbing-h.png",
    alt: "The first full design, with the h ruler being dragged",
    title: "First full design",
    tag: "FV 01",
    text: "The page as one instrument: pick a function, transform it, read the points. Dragging h lights its letter, equation term, and plane shift together.",
  },
  {
    image: "fv02-explaining-h.png",
    alt: "An explainer for the horizontal shift beside the panel",
    title: "Help that teaches the math",
    tag: "FV 02",
    text: "Per-transform explainers, a first-visit cue, and equation terms that identify themselves on hover.",
  },
  {
    image: "fv03-equation.png",
    alt: "A large equation across the top with a ruler open under one of its numbers",
    title: "The equation as the control",
    tag: "FV 03 · variation",
    text: "No side panel: drag numbers directly inside the equation, opening a ruler underneath the active term.",
  },
  {
    image: "fv04-dragging-a.png",
    alt: "A box drawn on the curve while the a ruler is dragged",
    title: "Everything in sync",
    tag: "FV 04",
    text: "Dragging a draws the step it measures directly on the curve, with a ghost of P showing its starting position.",
  },
  {
    image: "fv09-recipe.png",
    alt: "A panel of four steps, each with a small graph, beside the main graph",
    title: "Build f from g",
    tag: "FV 09 · variation",
    text: "The sidebar turns into a four-step transform recipe in order of application, each paired with a mini before-and-after plane.",
  },
  {
    image: "fv11-anchor.png",
    alt: "A diamond handle on the curve being dragged, with h and k marked on the axes",
    title: "Shape it on the plane",
    tag: "FV 11 · variation",
    text: "Direct handles on the curve itself: drag the diamond to translate the curve while h and k update in lockstep.",
  },
] as const

const boards = [
  {
    name: "choices",
    alt: "Three page layouts side by side, one marked recommended",
    title: "The choices behind the first design",
    text: "Each layout and interaction choice drawn side by side with the recommended option and rationale.",
  },
  {
    name: "six-themes",
    alt: "The Function Viewer in three dark and three light themes",
    title: "All six themes",
    text: "The same screen across every light and dark theme to verify color balance and contrast before coding.",
  },
  {
    name: "components",
    alt: "A sheet of controls, readouts and markers in all their states",
    title: "Every part, every state",
    text: "Every control, readout, and plane marker drawn in resting, hover, active, and focus states alongside its code path.",
  },
  {
    name: "motion",
    alt: "Strips of frames showing a curve springing back, and a timing table",
    title: "Motion, frame by frame",
    text: "Computed animation frames and a timing table specifying what moves, its duration, and its easing curve.",
  },
  {
    name: "specs",
    alt: "A table mapping each part of the screen to the code it changes",
    title: "The handoff",
    text: "Screen regions mapped straight to component files and state ownership so coding starts without guesswork.",
  },
  {
    name: "decisions",
    alt: "A table of 24 decisions with a recommendation for each",
    title: "Every decision in one place",
    text: "All 24 open calls flagged during the design run, each paired with a concrete recommendation.",
  },
] as const

export const FigmaPhase = () => {
  return (
    <PhasePage
      phase={figma}
      lede="Step 1's prototype proved the core gestures, so I fed it and the concept art to a UX agent working directly in Figma. Over 13 rounds, the agent explored competing layouts, merged the strongest ideas into one visual spec across all six themes, and paired the boards with explicit anti-jank rules for the coding agent."
    >
      <h2 className={style.heading}>Why Figma beats Markdown specs</h2>
      <p className={style.sub}>
        A Markdown spec describes a screen in prose and unit tests check numbers. In Figma, the agent draws
        every state of the interface side by side across all six themes, letting us review visual hierarchy at
        a glance and run 13 design rounds with zero throwaway code.
      </p>
      <p className={style.sub}>
        A local plugin server bridges the agent straight to Figma's plugin API to build frames, components,
        and variable collections. Every color binds to a variable named after the app's CSS custom property
        and every text layer uses one of the three chosen fonts, followed by an automated audit that flags any
        unbound color.
      </p>

      <h2 className={style.heading}>Instructions to avoid janky behavior</h2>
      <p className={style.sub}>
        Visual specs alone still leave room for subtle interaction bugs that AI coding agents miss when
        evaluating screenshots: controls jumping as equations wrap, stale hover highlights, or planes drifting
        after a stationary release. Pairing the Figma boards with concrete anti-jank instructions gave the
        coding agent clear invariants from the start.
      </p>
      <div className={style.grid}>
        {antiJankRules.map((rule) => (
          <div key={rule.title} className={style.pick}>
            <span className={style.label}>{rule.area}</span>
            <b className={style.caption_title}>{rule.title}</b>
            <span className={style.muted}>{rule.text}</span>
          </div>
        ))}
      </div>

      <h2 className={style.heading}>The recommended design</h2>
      <p className={style.sub}>
        The strongest ideas from all 13 rounds merged into one cohesive spec. Click any picture for full size.
      </p>
      <div className={style.grid}>
        {recommended.map((shot) => (
          <Shot key={shot.image} image={art(`recommended/${shot.image}`)} alt={shot.alt} title={shot.title}>
            {shot.text}
          </Shot>
        ))}
      </div>

      <h2 className={style.heading}>Thirteen rounds of ideas</h2>
      <p className={style.sub}>
        Each round lives in its own column on the same Figma page. Earlier rounds refine the core sidebar
        instrument, while variations test radical alternatives before merging the best details back in.
      </p>
      <div className={style.grid}>
        {rounds.map((shot) => (
          <Shot
            key={shot.image}
            image={art(`rounds/${shot.image}`)}
            alt={shot.alt}
            title={
              <>
                {shot.title} <Tag>{shot.tag}</Tag>
              </>
            }
          >
            {shot.text}
          </Shot>
        ))}
      </div>

      <h2 className={style.heading}>Visual spec boards</h2>
      <p className={style.sub}>
        Every state drawn, every theme checked, and every animation timed frame by frame so the coding agent
        can build from exact measurements instead of guessing. Click any board to inspect it full size.
      </p>
      <div className={style.grid}>
        {boards.map((board) => (
          <Shot
            key={board.name}
            image={art(`thumbs/${board.name}.jpg`)}
            href={art(`boards/${board.name}.png`)}
            alt={board.alt}
            title={board.title}
          >
            {board.text}
          </Shot>
        ))}
      </div>

      <h2 className={style.heading}>See it in Figma</h2>
      <figure className={`${style.feature} ${style.shot}`}>
        <a href={figmaPage} target="_blank" rel="noreferrer">
          <img
            src={art("thumbs/index.jpg")}
            alt="The index board of the Function Viewer v2 page in Figma"
            loading="lazy"
          />
        </a>
        <figcaption className={style.caption}>
          <b className={style.caption_title}>400 Final Spec</b>
          Opens the final spec page at the &ldquo;Start here&rdquo; guide, with the exploration rounds and
          visual spec boards in the same Figma file.
          <CtaLink phase={figma} href={figmaPage}>
            Open the final spec in Figma
          </CtaLink>
        </figcaption>
      </figure>
    </PhasePage>
  )
}
