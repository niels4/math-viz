import { PhasePage, Shot } from "./DevPage"
import { progression, webApp } from "./phases"

import style from "./DevPages.module.css"

const shot = (file: string) => progression(`03-web-app/${file}`)

const architecture = [
  {
    area: "URL state",
    title: "Page-owned query parameters",
    text: "Shareable state (function, transforms, point P, and camera view) is bound in each page file via debounced queryParamAtom definitions and passed down as typed props, decoupling views from global URL keys.",
  },
  {
    area: "View boundaries",
    title: "Strict TypeScript 7 & view-local state",
    text: "Ephemeral hover, drag, and highlight state stays in view-local Jotai atoms. Relative imports stay inside each view folder, while oxlint and strict TypeScript 7 enforce clean component and token boundaries.",
  },
  {
    area: "Rendering",
    title: "Single-source Canvas 2D in display-p3",
    text: "Every animation loop (pan inertia, curve draw-on, flip/reset springs, and the 24 fps welcome hero) updates React state via requestAnimationFrame; useUpdateCanvas redraws the canvas solely from that state.",
  },
  {
    area: "Pointers",
    title: "Unified handle arbitration",
    text: "Every interactive point marker and curve handle registers as a PlotHandle or PlotMarker owned by useMouseHandles, resolving hit-testing, pointer capture, drag priority, and cursor feedback in one loop.",
  },
] as const

const verification = [
  {
    area: "Pointer feel",
    title: "Realistic hand-motion tests",
    text: "Automated tests simulate 1 px twitches after holding still and flicks released mid-motion, asserting that pan inertia stops dead on rest and glides cleanly on flick.",
  },
  {
    area: "Timing",
    title: "Separate timer & animation steps",
    text: "Unit tests step debounce timers and animation frames in separate act calls, while paused-clock Playwright checks verify curve draw-on and springs by elapsed milliseconds.",
  },
  {
    area: "Cross-browser",
    title: "Chromium, WebKit, and Firefox",
    text: "Playwright suites verify canvas rendering, native popover transitions, and layout geometry across all three engines instead of relying on a single browser.",
  },
  {
    area: "Color fidelity",
    title: "Wide-gamut display-p3 checks",
    text: "Canvas strokes render in display-p3 and are audited via WebKit and Firefox renders alongside sRGB-converted getImageData checks so plotted curves match CSS tokens.",
  },
  {
    area: "Accessibility",
    title: "Playwright ariaSnapshot trees",
    text: "Spoken equations, landmarks, and hidden decorative markers are asserted directly against browser accessibility trees so screen readers stay clear while scrubbing.",
  },
  {
    area: "Theme parity",
    title: "All six themes verified live",
    text: "Automated scripts drive the persisted theme atoms through every light and dark palette, confirming contrast, focus outlines, and grid legibility across all six themes.",
  },
] as const

const showcase = [
  {
    image: "welcome-page.jpg",
    href: "#",
    alt: "The MathViz welcome page with masked color lights and an animated parabola on a dark grid",
    title: "Welcome screen",
    text: "Fit-scaled hero layout with masked light glows and a 24 fps animated curve loop linking directly into the app.",
  },
  {
    image: "function-viewer-light.jpg",
    href: "#function-viewer?func=sinx&a=1.8&b=1.4&h=0.6&k=0.5&p=2.8",
    alt: "The Function Viewer in Educational Warm light theme plotting a transformed sine wave",
    title: "Light theme & trig functions",
    text: "Educational Warm showing a transformed sine wave, stacked fraction readout, dashed base curve, and pinned point P.",
  },
  {
    image: "function-viewer-themes.jpg",
    href: "#function-viewer?func=x2&a=0.5&h=1.5&k=-1&p=-1.5",
    alt: "The Function Viewer in Arctic Ice dark theme with the Settings popover open",
    title: "Theme switcher & live tokens",
    text: "Native popover settings menu switching between System, Dark, and Light modes across all six contrast-checked themes.",
  },
] as const

export const WebAppPhase = () => {
  return (
    <PhasePage
      phase={webApp}
      lede="With the Figma visual specs and anti-jank instructions from Step 2 in place, a Gemini coding agent built the desktop web application from the ground up in React 19, TypeScript 7, Jotai, CSS Modules, and Canvas 2D. Architecture boundaries stayed strict while automated cross-browser tests checked every interaction."
    >
      <h2 className={style.heading}>Architecture built to stay clear</h2>
      <p className={style.sub}>
        Giving an AI coding agent clear structural boundaries keeps velocity high without letting state sprawl
        across files. Each feature view owns its components, hooks, CSS Modules, and tests side by side, while
        URL persistence and canvas drawing follow one predictable data flow from top to bottom.
      </p>
      <div className={style.grid_two}>
        {architecture.map((item) => (
          <div key={item.title} className={style.pick}>
            <span className={style.label}>{item.area}</span>
            <b className={style.caption_title}>{item.title}</b>
            <span className={style.muted}>{item.text}</span>
          </div>
        ))}
      </div>

      <h2 className={style.heading}>Automated anti-jank verification</h2>
      <p className={style.sub}>
        Matching static Figma frames is only half the bar for an interactive math tool. Every anti-jank rule
        from Step 2 is backed by unit tests in jsdom and Chromium plus cross-browser Playwright checks so
        regressions fail immediately before code lands.
      </p>
      <div className={style.grid}>
        {verification.map((item) => (
          <div key={item.title} className={style.pick}>
            <span className={style.label}>{item.area}</span>
            <b className={style.caption_title}>{item.title}</b>
            <span className={style.muted}>{item.text}</span>
          </div>
        ))}
      </div>

      <h2 className={style.heading}>Built across every screen and theme</h2>
      <p className={style.sub}>
        Every view binds to fixed theme tokens and self-hosted variable fonts (Work Sans, Roboto Mono, and
        STIX Two Text), captured directly from the running app in WebKit to show true display-p3 curve colors.
        Click any card to open that exact state live.
      </p>
      <div className={style.grid}>
        {showcase.map((item) => (
          <Shot key={item.image} image={shot(item.image)} href={item.href} alt={item.alt} title={item.title}>
            {item.text}
          </Shot>
        ))}
      </div>

      <h2 className={style.heading}>Try it</h2>
      <figure className={`${style.feature} ${style.shot}`}>
        <a href="#function-viewer?func=x3&a=0.4&k=1.5&b=1.5&h=-1&p=2">
          <img
            src={shot("function-viewer-dark.jpg")}
            alt="The Function Viewer in Electric Cyan plotting a transformed cubic curve with point P pinned at (2.00, 4.70)"
            loading="lazy"
          />
        </a>
        <figcaption className={style.caption}>
          <b className={style.caption_title}>The Function Viewer</b>
          Pick a function, scrub transforms in the sidebar or drag the diamond and square handles directly on
          the curve, and sweep point P across the plane.{" "}
          <a href="#function-viewer">Open the Function Viewer</a>
        </figcaption>
      </figure>
    </PhasePage>
  )
}
