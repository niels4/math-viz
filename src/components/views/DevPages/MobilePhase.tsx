import { PhasePage, Shot } from "./DevPage"
import { mobile, progression } from "./phases"

import style from "./DevPages.module.css"

const shot = (file: string) => progression(`04-mobile/${file}`)

const portraitShots = [
  {
    image: "phone-portrait-dark.jpg",
    alt: "MathViz on a dark portrait phone plotting a transformed cubic curve with k, a, h, and b tags on the plane edges",
    title: "Full-bleed portrait plane",
    text: "The top bar tucks away so the plane claims maximum height, with the live equation, function picker, and point P slider stacked cleanly underneath.",
  },
  {
    image: "phone-portrait-scrub.jpg",
    alt: "Dragging the k transform tag on a portrait phone, opening a vertical gold ruler tape while highlighting +1.46 in the equation",
    title: "Live swipe tape on the plane",
    text: "Dragging the k tag opens an upright ruler tape beside the finger while lighting the matching equation term, plane guide, and point delta badge.",
  },
  {
    image: "phone-portrait-light.jpg",
    alt: "MathViz in Educational Warm light theme on a portrait phone plotting a transformed sine wave",
    title: "All six themes on mobile",
    text: "Educational Warm in portrait mode showing the same fixed-height stacked fraction readout, axis-aligned tags, and pinned point P.",
  },
] as const

const landscapeShots = [
  {
    image: "phone-landscape-dark.jpg",
    alt: "MathViz on a dark landscape phone with a compact left sidebar beside the full-height plane",
    title: "Split landscape layout (dark)",
    text: "A 260 px sidebar holds the brand bar, equation, 2×2 function grid, and P slider beside a full-height plane with an off-screen P indicator.",
  },
  {
    image: "phone-landscape-light.jpg",
    alt: "MathViz in Clean Teal light theme on a landscape phone plotting a transformed sine wave",
    title: "Split landscape layout (light)",
    text: "Clean Teal in landscape mode keeping curve handles, on-plane transform tags, and the Settings popover reachable without scrolling the plane.",
  },
] as const

const touchDetails = [
  {
    area: "On-plane controls",
    title: "Axis-aligned swipe tags",
    text: "In mobile view, TransformTags replaces the four desktop transform rows with compact k, a, h, and b tags pinned along their matching plane edges. Vertical tags scrub up and down; horizontal tags scrub left and right.",
  },
  {
    area: "Gesture precision",
    title: "Drag threshold & double-tap reset",
    text: "A 3 px drag threshold separates accidental taps from scrubs, while double-tapping any tag within 350 ms and 12 px springs that parameter straight back to its default value.",
  },
  {
    area: "Multi-touch camera",
    title: "Two-finger pinch & pan inertia",
    text: "useCamera tracks active pointers in a pointer map so two-finger pinch zooms smoothly around the midpoint between fingers, while single-finger flicks reuse the 80 ms release-velocity window.",
  },
  {
    area: "Responsive grids",
    title: "Separate portrait & landscape modes",
    text: "Portrait claims the full 100dvh viewport for the plane above stacked controls, while landscape switches to a 260 px sidebar with a 2×2 function picker and viewport-contained Settings scrolling.",
  },
  {
    area: "iOS Safari",
    title: "Long-press & callout suppression",
    text: "Canvas and scrub controls set touch-action: none alongside -webkit-user-select: none, -webkit-touch-callout: none, and -webkit-tap-highlight-color: transparent so long presses stay clean on iOS.",
  },
  {
    area: "Safe areas & hover",
    title: "Notch insets & hover-gated tips",
    text: "The document shell enables viewport-fit=cover and black-translucent status bars for edge-to-edge phones, and hover tooltips sit behind @media (hover: hover) so taps never leave stuck popups.",
  },
] as const

export const MobilePhase = () => {
  return (
    <PhasePage
      phase={mobile}
      lede="Shrinking a desktop sidebar onto a phone screen breaks an interactive graphing app. Step 4 designed dedicated portrait and landscape phone layouts, replaced sidebar sliders with axis-aligned swipe tags right on the plane, added two-finger pinch zoom, and hardened every gesture for iOS Safari."
    >
      <h2 className={style.heading}>Phone portrait & swipeable tags</h2>
      <p className={style.sub}>
        On tall phone screens, the canvas sits at the top edge-to-edge while the equation, function selector,
        and P slider tuck underneath. Each transform tag opens a live ruler tape along the direction it moves
        the curve. Click any screen for full size.
      </p>
      <div className={style.grid}>
        {portraitShots.map((item) => (
          <Shot key={item.image} image={shot(item.image)} alt={item.alt} title={item.title}>
            {item.text}
          </Shot>
        ))}
      </div>

      <h2 className={style.heading}>Phone landscape</h2>
      <p className={style.sub}>
        Rotating a phone switches from stacked portrait controls to a compact 260 px sidebar beside a
        full-height plane, keeping every control reachable by thumb without sacrificing graph area.
      </p>
      <div className={style.grid_two}>
        {landscapeShots.map((item) => (
          <Shot key={item.image} image={shot(item.image)} alt={item.alt} title={item.title}>
            {item.text}
          </Shot>
        ))}
      </div>

      <h2 className={style.heading}>Touch interactions & iOS Safari guards</h2>
      <p className={style.sub}>
        Touch screens expose a second class of UI jank: accidental text selection on long press, stuck hover
        tooltips, and pinch gestures fighting handle drags. Each detail is handled explicitly and verified
        with touch-enabled Playwright tests.
      </p>
      <div className={style.grid}>
        {touchDetails.map((item) => (
          <div key={item.title} className={style.pick}>
            <span className={style.label}>{item.area}</span>
            <b className={style.caption_title}>{item.title}</b>
            <span className={style.muted}>{item.text}</span>
          </div>
        ))}
      </div>
    </PhasePage>
  )
}
