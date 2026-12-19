---
name: canvas-plane
description: Extend CartesianPlane and FunctionViewer/plane safely while preserving fixed label/marker placement, PlotHandle/PlotMarker pointer arbitration, single-loop rAF updates, display-p3 rendering, and iOS touch guards.
---

# Extending CartesianPlane and Plane Overlays

Use this guide when modifying `src/components/views/CartesianPlane/` or `src/components/views/FunctionViewer/plane/`.

## 1. Architecture and ownership

- `CartesianPlane` (`src/components/views/CartesianPlane/CartesianPlane.tsx`) owns:
  - Canvas sizing via `useResizeObserver` and visible-range math via `computeVisibleRange` (`state.ts`).
  - Camera URL state (`centerParam`, `scaleParam`) and single-loop physics in `hooks/useCamera.ts` (pan, 80 ms flick glide window, cursor-anchored wheel zoom with `0.001` relative snap epsilon, and two-finger pinch).
  - Centralized pointer arbitration in `hooks/useMouseHandles.ts` across all `[...handles, ...markers]`.
  - Pure grid geometry (`draw/grid.ts`), canvas drawing (`draw/drawCartesianPlane.ts`, `draw/drawScaleLegend.ts`), and font-gated redraws (`hooks/useUpdateCanvas.ts`).
  - `HtmlOverlay` (`HtmlOverlay.tsx`) for HTML controls and tags layered over the canvas.
- `Plot` (`src/components/views/FunctionViewer/plane/Plot.tsx`) composes domain curves (`usePlotCurves`, `transformCurves`), handles (`useTransformHandles`), guide lines (`transformLines`), markers (`P` and `Q` via `usePointHandle` and `qXAtom`), and the `TransformTags` overlay.

## 2. Fixed placement and draw order

- **Never dodge positions dynamically**: every grid tick label, point marker, and point coordinate label computes its coordinates as a pure function of its own inputs (`layoutGrid`, `layoutLabels`, `drawLabel`).
- **Off-edge clamping**: `drawLabel` in `draw/drawCartesianPlane.ts` keeps point labels at least `12` px (`labelEdgeMargin`) inside the canvas bounds and draws a directional arrow when the point lies off-screen.
- **Fixed draw order resolves overlaps**: `drawCartesianPlane` renders strictly in this sequence:
  1. Grid lines (`drawGrid`)
  2. Axes (`drawAxis`) and axis tick labels (`drawAxisLabels`, only once `font !== null`)
  3. Dashed curves (`curve.dashed`)
  4. Transform guide lines (`drawLine`)
  5. Solid curves (`!curve.dashed`)
  6. Inactive markers (no `dropLines` or `guide`) and their labels
  7. Handles (`diamond` and `square`)
  8. Active markers (`dropLines` or `guide`) with their drop lines, vertical guide, marker glyph, and label last so active `P`/`Q` markers stay legible over handles and curves.

## 3. Adding interactive handles or markers

- Represent every interactive plane target as a `PlotHandle` or `PlotMarker` with `handlers` (`onHover`, `onHoverEnd`, `onPointerDown`, `onDrag`, `onPointerUp`).
- Do not add separate hover, drag, or cursor state in a view or hook. `useMouseHandles` owns `hovering`, `dragging`, pointer capture, and `data-cursor` (`"pan"`, `"grab-hover"`, `"grab-active"`), and passes `dragging` to `useCamera` so dragging a handle blocks camera panning.
- `hitTest` in `draw/drawCartesianPlane.ts` uses exact handle shapes (`diamondRadius = 10`, `squareSide = 16`) for mouse pointers on handles and a `48` px square (`markerHitBox = 48`) for markers and for all `pointerType === "touch"` hits.
- Format coordinate labels with `formatNumber` (`src/util/format.ts`) so two decimals and Unicode minus `−` (U+2212) stay consistent.

## 4. Canvas updates, fonts, and animation

- `useUpdateCanvas` opens a `2d` context with `{ colorSpace: "display-p3" }`, sizes the backing store to `Math.round(grid.width * dpr)` × `Math.round(grid.height * dpr)`, sets `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)`, clears once, and invokes `drawPlane` via `useHotReload`.
- Never draw to the canvas from refs outside `useUpdateCanvas`.
- Drive animations from `requestAnimationFrame` hooks that update React state each frame (`usePlotCurves.ts`, `useShownTransform.ts`, `WelcomePage/useWelcomeLoop.ts`), respecting `canAnimate()` (`prefers-reduced-motion: reduce`).
- `useCanvasFont(planeFont)` awaits `Promise.allSettled` on `planeFont`, `labelLetterFont`, and `labelNumberFont` before returning non-null so canvas text does not flash in a fallback face on cold load.

## 5. Touch and pointer safeguards

- Keep `touch-action: none`, `user-select: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none`, and `-webkit-tap-highlight-color: transparent` on `.cartesian_plane` and touch-scrubbed overlays (`TransformTags.module.css`) so iOS Safari does not trigger text selection or image copy callouts during long presses.
- Call `selectNothingUntilRelease` (`src/util/pointer/selectNothing.ts`) on non-canvas drag surfaces (such as scrub boxes) to suppress `selectstart` during pointer drags.
