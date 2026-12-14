---
name: add-page
description: Add, rename, or remove hash-routed pages under src/pages/ and build matching view folders under src/components/views/ with typed CSS Modules and jsdom/Chromium tests.
---

# Adding or Modifying a Page and View

Follow this workflow when adding, renaming, or removing a route in `math-viz-gemini`.

## 1. Create or update the page file

Pages live under `src/pages/` and end with `.page.tsx`:

- Root route (`#`): `src/pages/_root.page.tsx`
- Fallback 404 route: `src/pages/_not_found.page.tsx`
- Standard route (`#<slug>` or `#<dir>/<slug>`): lowercase alphanumeric segments joined by single hyphens, matching `^[a-z0-9](-?[a-z0-9])*$` (validated by `scripts/generateRoutes.ts`).

Each `.page.tsx` file exports the page component as `default`:

```tsx
import { ExampleView } from "#src/components/views/ExampleView/ExampleView"

const ExamplePage = () => <ExampleView />

export default ExamplePage
```

## 2. Regenerate the route manifest

Run the route generator whenever a `.page.tsx` file is added, renamed, or removed:

```zsh
npm run generate
```

This overwrites `generated/routes.ts` (imported by `src/main.tsx` and `#generated/routes.ts`). Commit `generated/routes.ts` alongside the page changes.

## 3. Create the view folder

Place the view implementation under `src/components/views/<ViewName>/`:

- `<ViewName>.tsx` and `<ViewName>.module.css`
- Optional `state/state.ts` for non-URL Jotai atoms (define `queryParamAtom` bindings in `src/pages/<slug>.page.tsx` and pass them down to the view as props)
- `<ViewName>.test.tsx`

Observe these module rules:

- **Import boundaries**: use relative imports (`./`, `../`) only within `src/components/views/<ViewName>/`. Import everything outside that folder via `#src/*`, `#generated/*`, or `#test`.
- **Component-only `.tsx` exports**: `oxlint` enables `react/only-export-components`. Put helper functions, constants, and atoms in `.ts` files so `.tsx` modules export only React components and erased TypeScript types.
- **Fixed theme tokens**: reference tokens from `src/style/style_vars.module.css` and `src/style/themes/mathviz_*.module.css` directly in your CSS Module. Never branch styles on `data-theme`.
- **No unsolicited comments**: keep code, tests, and CSS free of comments.

## 4. Regenerate typed CSS Module `.d.ts` files

`unplugin-typed-css-modules` fails `npm run build` if any `*.module.css.d.ts` is missing or stale. After adding or editing any `*.module.css`, regenerate `.d.ts` files without touching `docs/`:

```zsh
TCM_FORCE_BUILD=true DISABLE_WTR=1 npx vite build --outDir .local/tcm-tmp && rm -rf .local/tcm-tmp
```

Commit the generated `*.module.css.d.ts` file next to its `*.module.css` file. Never edit `.d.ts` files by hand.

## 5. Write tests and verify

In `<ViewName>.test.tsx`:

- Reset location hash via `updateLocationHash` from `#test` in `beforeEach`/`afterEach`.
- Render once per test and wait for query-param-driven UI with `expect.poll` or `expect.element`.
- Gate tests that measure layout or use native `popover` with `it.runIf(isBrowser())`.

Run the full verification suite:

```zsh
npm run format
npm test
npm run test:run:browser
DISABLE_WTR=1 npm run build
```
