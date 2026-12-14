# MathViz (`math-viz-gemini`)

MathViz is an interactive mathematics visualization web application built with React 19, TypeScript 7, Vite 8, Jotai, CSS Modules, and Canvas 2D (`display-p3`).

## Directory layout

- `index.html`: document shell with `viewport-fit=cover` and `apple-mobile-web-app-status-bar-style` set to `black-translucent`.
- `src/pages/`: hash-routed page entrypoints (`_root.page.tsx`, `_not_found.page.tsx`, `function-viewer.page.tsx`).
- `generated/routes.ts`: auto-generated route table imported by `src/main.tsx`.
- `scripts/`: build-time scripts (`generateRoutes.ts`, `generate-routes.script.ts`, `generateRoutes.test.ts`).
- `src/components/router/`: hash router (`Router.tsx`), low-level URL/history hooks (`router-hooks.ts`, `router-util.ts`), and debounced URL state atoms (`queryParamAtom.ts`).
- `src/components/hooks/`: shared hooks (`useDevicePixelRatio.ts`, `useFitWidth.ts`, `useHotReload.ts`, `useResizeObserver.ts`).
- `src/components/icons/`: inline SVG icon components (`icons.tsx`, `ResetIcon.tsx`).
- `src/components/ui/`: shared UI primitives (`Tip.tsx`, `Tip.module.css`).
- `src/components/views/`: feature views (`CartesianPlane/`, `FunctionViewer/`, `TopBar/`, `WelcomePage/`).
- `src/state/`: app-wide Jotai state (`useAppTheme.ts`).
- `src/style/`: global reset and `@font-face` declarations (`global.css`), spacing/typography/z-index variables (`style_vars.module.css`), self-hosted `.woff2` fonts (`fonts/`), and six theme token stylesheets (`themes/mathviz_*.module.css`).
- `src/util/`: pure formatting and DOM helpers (`format.ts`, `async.ts`, `viewTransition.ts`, `pointer/selectNothing.ts`).
- `src/test/`: Vitest harness (`includes.tsx` aliased as `#test`, `jsdom-setup.ts`, `browser-setup.ts`).

## Commands

| Command                                                                                              | Purpose                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                                                                        | Start Vite dev server                                                                                                                                |
| `npm test`                                                                                           | Run `oxlint`, `tsc -b --noEmit`, and `vitest` (`jsdom` project with coverage); must pass before work is done                                         |
| `npm run test:run:browser`                                                                           | Run Vitest in headless Chromium (`browser` project); required for layout and `popover` tests (`it.runIf(isBrowser())`), router, and harness behavior |
| `npx vitest run <file> -t "<name>"`                                                                  | Run a single test across both `jsdom` and `browser` projects                                                                                         |
| `npm run generate`                                                                                   | Regenerate `generated/routes.ts` after adding, removing, or renaming `src/pages/*.page.tsx`                                                          |
| `npm run format`                                                                                     | Format code and Markdown tables with `oxfmt --write`; run before `npm test`                                                                          |
| `DISABLE_WTR=1 npm run build`                                                                        | Typecheck (`tsc -b`) and build production assets into `docs/` without the dev WebSocket text relay plugin                                            |
| `TCM_FORCE_BUILD=true DISABLE_WTR=1 npx vite build --outDir .local/tcm-tmp && rm -rf .local/tcm-tmp` | Regenerate all `*.module.css.d.ts` files without touching `docs/`                                                                                    |

## Architecture and coding rules

- **Strict TypeScript 7, lint, and formatting**:
  - `tsconfig.app.json` enables `strict`, `noUncheckedIndexedAccess` (`arr[i]` is `T | undefined`), `exactOptionalPropertyTypes` (type optional props that may receive `undefined` as `prop?: T | undefined`), `noPropertyAccessFromIndexSignature` (use `process.env["FOO"]`), `verbatimModuleSyntax` (`import type`), `erasableSyntaxOnly` (no `enum` or parameter properties), `noUnusedLocals`, and `noUnusedParameters`.
  - `.oxlintrc.json` enforces `typeAware`, `reportUnusedDisableDirectives: "error"`, `curly: "error"`, `react/rules-of-hooks: "error"`, `react/only-export-components: "error"`, and `typescript/no-deprecated: "error"`. Keep non-component helper functions and constants in `.ts` modules so `.tsx` files only export React components and erased types.
  - `.oxfmtrc.json` configures `semi: false`, `printWidth: 110`, and sorted imports. Run `npm run format` after editing code or Markdown.
- **Import boundaries**:
  - Relative imports (`./`, `../`) stay strictly inside the current view folder (`src/components/views/<View>/`).
  - Any import crossing outside that view folder uses package subpath imports (`#src/*`, `#generated/*`, or `#test`).
- **Router and URL state**:
  - Route files under `src/pages/` follow `^[a-z0-9](-?[a-z0-9])*\.page\.tsx$` (aside from `_root.page.tsx` and `_not_found.page.tsx`). Run `npm run generate` whenever pages change.
  - URL-persisted state uses `queryParamAtom` (`src/components/router/queryParamAtom.ts`), which owns debounce, flush, and value equality. Define `queryParamAtom` bindings in `src/pages/*.page.tsx` and pass them down to view components as a typed `ParamDef` object; views and subcomponents consume them via `useParam` (or `localParam` fallbacks) and never define global query parameters directly. Keep `router-hooks.ts` low-level (`history.replaceState` for param writes; listeners fire only when raw URL text for that key changes).
- **Shared view state**:
  - Non-URL shared view state lives in Jotai atoms in `<View>/state/state.ts`; page-passed parameters flow down via props or view-local context.
  - Each constant or token lives in one place; never duplicate values across files or CSS rules.
- **Canvas plane**:
  - Every interactive plane object is a `PlotHandle` or `PlotMarker` with `handlers`. `useMouseHandles` owns hover, drag, pointer capture, and cursor state for all of them.
  - Animations run via `requestAnimationFrame` loops that update React state each frame; `useUpdateCanvas` redraws in its effect. Never draw to the canvas from refs outside `useUpdateCanvas`, and do not add animation libraries.
  - Label and marker placement is a pure function of its inputs at fixed positions; draw order in `drawCartesianPlane.ts` settles overlaps instead of dodging dynamically.
  - Numeric readouts and plane coordinate boxes format values to two decimals with `formatNumber` (using Unicode minus `−` U+2212 and `"0.00"` for `-0`) so the decimal point stays fixed across modes.
- **Themes and CSS Modules**:
  - Theme modules (`src/style/themes/mathviz_*.module.css`) define app-wide tokens only. View-specific colours bind to fixed theme tokens in their own CSS module (for example `--ink: var(--param-a)` or `var(--ordinal-05)`), never conditionally on `data-theme`.
  - Never hand-edit `*.module.css.d.ts` files. After editing or creating a `*.module.css` file, regenerate `.d.ts` files and commit them beside their stylesheet.
  - Responsive layouts in `FunctionViewer.tsx` attach unscoped `mobile` and `portrait` classes to the root container (`cn(style.page, { mobile, portrait })`), targeted from child CSS modules via `:global(.mobile)` and `:global(.portrait)`.
- **Effect dependencies**:
  - Never suppress lint on an effect's dependency array and never include unread dependencies. To rerun an effect on an external trigger or hot reload, read a hook value inside the effect, as `useUpdateCanvas` reads `useHotReload`'s `draw`.

## Comments, testing, and cross-browser notes

- **No unsolicited comments**: do not write comments in code, tests, CSS, SVGs, or scripts. Only justified lint/type directives (such as `// @ts-expect-error`) and generated `*.module.css.d.ts` headers are allowed.
- **Testing conventions**:
  - Name tests after user-visible behavior and test data after its domain meaning (such as `scale=1`).
  - Structure tests as scenario steps, asserting intermediate states. Regression tests for fixes must fail without the fix.
  - Simulate realistic pointer motion (including 1 px twitches after a rest and flicks released while moving).
  - Run debounce timers and animation frames in separate `act` calls.
  - Poll for query-param-driven UI (`expect.poll`, `expect.element`) because URL sync occurs in an effect. Render once per test.
  - Gate tests that require real browser layout or `popover` rendering with `it.runIf(isBrowser())`.
- **Touch and iOS Safari**:
  - Elements handling touch gestures require `-webkit-user-select: none`, `-webkit-touch-callout: none`, `-webkit-tap-highlight-color: transparent`, and `touch-action: none` alongside `user-select: none` so long presses on iOS Safari do not trigger text selection or image copy callouts.
  - Preserve `viewport-fit=cover` and `apple-mobile-web-app-status-bar-style` (`black-translucent`) in `index.html`.
- **Display-P3 screenshots**:
  - The plane canvas draws in `display-p3`. Chromium Playwright screenshots render canvas P3 channels as sRGB (producing muted colours), whereas WebKit, Firefox, and Chromium `getImageData(..., { colorSpace: "srgb" })` report accurate colours.
- **Project skills**:
  - See `.agents/skills/add-page/SKILL.md`, `.agents/skills/canvas-plane/SKILL.md`, and `.agents/skills/browser-checks/SKILL.md` for step-by-step workflows.

## Git hygiene

- Keep `.local/`, `docs/`, and `coverage/` untracked.
- End every commit message with `Co-Authored-By: Gemini <noreply@google.com>`.
- There is no configured remote; commit cleanly on working branches and merge into `main` only on explicit approval.
