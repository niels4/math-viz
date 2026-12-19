# MathViz (`math-viz-gemini`)

Interactive mathematics visualization web app built with React 19, TypeScript 7, Vite 8, Jotai, CSS Modules, and Canvas 2D (`display-p3`).

## Directory layout

- `src/pages/`: hash-routed page entrypoints (`_root`, `_not_found`, `function-viewer`, `dev`, `dev/{concept,figma,web-app,mobile}`).
- `generated/routes.ts`: auto-generated route manifest imported by `src/main.tsx`.
- `scripts/`: route generator (`generateRoutes.ts`, `generate-routes.script.ts`, tests).
- `src/components/router/`: hash router (`Router.tsx`), low-level URL/history hooks (`router-hooks.ts`), and debounced URL atoms (`queryParamAtom.ts`).
- `src/components/views/`: feature views (`CartesianPlane/`, `DevPages/`, `FunctionViewer/`, `TopBar/`, `WelcomePage/`).
- `src/components/{hooks,icons,ui}/`: shared hooks, inline SVG icons, and UI primitives (`Tip`).
- `src/state/`: app-wide Jotai state (`useAppTheme.ts`).
- `src/style/`: global reset, `@font-face` rules, self-hosted `.woff2` fonts, `style_vars.module.css`, and six theme stylesheets (`themes/mathviz_*.module.css`).
- `public/dev/progression/`: static dev-page galleries, HTML font/color labs, Figma exports, and live app captures.
- `src/test/`: Vitest harness (`#test` -> `includes.tsx`, jsdom and browser setups).

## Commands

| Command                                                                                              | Purpose                                                                                             |
| ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `npm run dev`                                                                                        | Start Vite dev server                                                                               |
| `npm test`                                                                                           | Run `oxlint`, `tsc -b --noEmit`, and `vitest` (`jsdom` with coverage); required before work is done |
| `npm run test:run:browser`                                                                           | Run Vitest in headless Chromium (`browser` project) for layout, `popover`, and router tests         |
| `npx vitest run <file> -t "<name>"`                                                                  | Run a single test across `jsdom` and `browser` projects                                             |
| `npm run generate`                                                                                   | Regenerate `generated/routes.ts` after adding, removing, or renaming `src/pages/*.page.tsx`         |
| `npm run format`                                                                                     | Format code and Markdown tables with `oxfmt --write`; run before `npm test`                         |
| `DISABLE_WTR=1 npm run build`                                                                        | Typecheck and build production assets into `docs/` without WTR                                      |
| `TCM_FORCE_BUILD=true DISABLE_WTR=1 npx vite build --outDir .local/tcm-tmp && rm -rf .local/tcm-tmp` | Regenerate all `*.module.css.d.ts` files without touching `docs/`                                   |

## Architecture and coding rules

- **Component-only `.tsx` exports**: keep non-component helpers, constants, and atoms in `.ts` modules so `.tsx` files export only React components and erased types.
- **Import boundaries**: relative imports (`./`, `../`) stay inside the current view folder (`src/components/views/<View>/`). Cross-folder imports use `#src/*`, `#generated/*`, or `#test`.
- **Router and URL state**: define `queryParamAtom` bindings in `src/pages/*.page.tsx` and pass them down to views as typed `ParamDef` props; views consume them via `useParam` (or `localParam`) and never define global query parameters directly. Keep `router-hooks.ts` low-level (`history.replaceState` for param writes; listeners fire only when raw URL text changes).
- **Shared view state**: non-URL shared view state lives in Jotai atoms in `<View>/state/state.ts`. Keep each constant or token in one place.
- **Canvas plane**: every interactive plane object is a `PlotHandle` or `PlotMarker` owned by `useMouseHandles`. Animations run in `requestAnimationFrame` loops that update React state each frame; `useUpdateCanvas` redraws in its effect. Never draw to the canvas from refs outside `useUpdateCanvas`, and do not add animation libraries. Label and marker placement is a pure function of coordinates; draw order in `drawCartesianPlane.ts` settles overlaps. Format readouts to two decimals with `formatNumber` (Unicode minus `−`, `"0.00"` for `-0`).
- **Themes and CSS Modules**: theme stylesheets define app-wide tokens only; view-specific colors bind to fixed tokens in their own CSS Module, never conditionally on `data-theme`. Never hand-edit `*.module.css.d.ts`; regenerate and commit them beside their stylesheet. `FunctionViewer.tsx` attaches unscoped `mobile` and `portrait` classes targeted via `:global(.mobile)` and `:global(.portrait)`.
- **Effect dependencies**: never suppress lint on an effect dependency array or add unread dependencies; trigger reruns by reading a hook value inside the effect (as `useUpdateCanvas` reads `useHotReload`).

## Comments, testing, and browser rules

- **No unsolicited comments**: keep code, tests, CSS, SVGs, and scripts free of comments (only justified lint/type directives and generated `.d.ts` headers).
- **Testing**: name tests after user-visible behavior and data after domain meaning; assert intermediate scenario steps; make regression tests fail without the fix; simulate realistic pointer motion (1 px twitches after rest, flicks released mid-motion); run debounce timers and animation frames in separate `act` calls; render once per test and poll URL-synced UI (`expect.poll`, `expect.element`); gate real layout and `popover` tests with `it.runIf(isBrowser())`.
- **Touch and iOS Safari**: elements handling touch gestures need `-webkit-user-select: none`, `-webkit-touch-callout: none`, `-webkit-tap-highlight-color: transparent`, `touch-action: none`, and `user-select: none`. Preserve `viewport-fit=cover` and `apple-mobile-web-app-status-bar-style` (`black-translucent`) in `index.html`.
- **Project skills**: see `.agents/skills/add-page/SKILL.md`, `.agents/skills/canvas-plane/SKILL.md`, and `.agents/skills/browser-checks/SKILL.md` (including `display-p3` screenshot rules).

## Git hygiene

- Keep `.local/`, `docs/`, and `coverage/` untracked.
- End every commit message with `Co-Authored-By: Gemini <noreply@google.com>`.
- Commit cleanly on working branches; merge into `main` only on explicit approval.
