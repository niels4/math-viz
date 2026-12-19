---
name: browser-checks
description: Run cross-browser Playwright visual, camera, animation, accessibility (ariaSnapshot), and theme checks across Chromium, WebKit, and Firefox for math-viz-gemini.
---

# Cross-Browser Playwright and Visual Checks

Use this guide when verifying layout, canvas drawing, animations, themes, or accessibility in Chromium, WebKit, and Firefox.

## 1. Local server and script setup

- Target the session's running disk-only Vite server (`http://localhost:$MATHVIZ_DISK_PORT`) so live editor buffers never interfere. Only if no disk server is running, start a preview server on port `5210` with `DISABLE_WTR=1` (never use ports `5173` or `5174`):

```zsh
DISABLE_WTR=1 npm run build
DISABLE_WTR=1 npx vite preview --port 5210
```

- Place temporary verification scripts under `.local/playwright/` (gitignored) so they resolve `playwright` from the worktree's `node_modules`.
- Write any screenshots or recordings to `/opt/dev/tmp/<dir>/`.
- If Playwright reports a missing browser executable in `~/Library/Caches/ms-playwright`, install it without admin privileges:

```zsh
npx playwright install chromium firefox webkit
```

## 2. Setting themes deterministically

Configure themes in `page.addInitScript` before `page.goto` using the JSON-encoded `localStorage` keys owned by `src/state/useAppTheme.ts`:

- `mathviz-light-dark`: `"system"`, `"dark"`, or `"light"`
- `mathviz-dark-theme`: `"arctic-ice"`, `"electric-cyan"`, or `"midnight-violet"`
- `mathviz-light-theme`: `"educational-warm"`, `"clean-teal"`, or `"sage-editorial"`

```js
await page.addInitScript(() => {
  localStorage.setItem("mathviz-light-dark", JSON.stringify("light"))
  localStorage.setItem("mathviz-light-theme", JSON.stringify("clean-teal"))
})
```

Changing only `document.body.className` leaves Jotai theme atoms out of sync. Verify DOM CSS values directly with `getComputedStyle` before sampling pixels.

## 3. Reading exact drawn canvas frames

`drawCartesianPlane.ts` clears the canvas once per frame and draws axis tick labels via `fillText`:

- Wrap `CanvasRenderingContext2D.prototype.clearRect` and `fillText` in an init script to record every drawn frame's timestamp and label coordinates.
- Subtract `canvas.clientLeft` and `canvas.clientTop` from pointer or layout positions because `.cartesian_plane` has a `1` px border.
- Two x-axis labels yield `pxPerUnit`, and one y-axis label recovers the exact plane coordinates under any canvas pixel without pixel-diffing.

## 4. Paused-clock animation checks

For deterministic animation checks (such as curve draw-on in `usePlotCurves.ts` or spring motion in `useShownTransform.ts`):

- Call `await page.clock.install({ time: 0 })` and `await page.clock.pauseAt(1000)` before `page.goto`.
- Step time with `await page.clock.runFor(ms)`.
- Dispatch clicks via `page.mouse` at element `boundingBox()` centers (locator actionability waits require live animation frames).
- Capture the canvas via `canvas.toDataURL()`.
- Compare engines by elapsed milliseconds, not frame count (headless Firefox can fire more frames per second than Chromium or WebKit).

## 5. Display-P3 canvas colours in screenshots

`useUpdateCanvas` uses `{ colorSpace: "display-p3" }`. Playwright Chromium screenshots interpret canvas P3 values as sRGB, making canvas strokes look desaturated compared to CSS tokens. WebKit and Firefox screenshots, as well as `ctx.getImageData(..., { colorSpace: "srgb" })` inside Chromium, show true sRGB-converted colours. Use WebKit or Firefox screenshots when inspecting canvas colours visually.

## 6. Accessibility, touch, and layout notes

- **Screen-reader output**: `locator.ariaSnapshot()` reflects roles, names, and visually hidden helper text while excluding `aria-hidden="true"` spans (mirroring `spoken` in `FunctionReadout.test.tsx`).
- **Vitest browser environment**: `npm run test:run:browser` renders components without importing `src/style/global.css` or `themes/` unless the test explicitly applies `appThemeClasses[...]` and `styleVars.style_vars`. Gate layout and `popover` tests with `it.runIf(isBrowser())`.
- **Two-finger pinch in Chromium**: emulate multi-touch with `hasTouch: true` and CDP `Input.dispatchTouchEvent` (`touchStart`, `touchMove`, `touchEnd` matching touch points by `id`).
- **Safe-area insets in Chromium**: emulate device notches over CDP via `Emulation.setSafeAreaInsetsOverride`.
- **Value boxes (`ScrubValue`)**: the text `<input>` keeps `pointer-events: none` until opened; click its parent box (`field.locator("..")`) to focus or scrub.
- **Performance over animating canvases**: avoid `filter: blur()` on backdrops under a 60 fps canvas (prefer static SVG masks such as `light_top.svg` and `light_body.svg`). Judge WebKit animation cadence from in-page frame timestamps rather than Playwright `recordVideo` frame spacing.
