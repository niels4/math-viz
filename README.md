# MathViz

A portfolio project by Niels Nielsen ([niels4.dev](https://niels4.dev)). Interactive math visualizations for the browser, built with React, TypeScript, Vite, and `display-p3` Canvas 2D to develop and demonstrate a design-first AI workflow.

- **[Open the live app](https://niels4.github.io/math-viz/)** ([Function Viewer](https://niels4.github.io/math-viz/#function-viewer))
- **[Open the Rust + SDL3 WebAssembly port](https://niels4.github.io/math-viz-rust/)** ([math-viz-rust on GitHub](https://github.com/niels4/math-viz-rust))
- **[Read the developer pages](https://niels4.github.io/math-viz/#dev)**
- **[View the design spec in Figma](https://www.figma.com/design/yj7gdCaBuQw4X2806iUHRc/MathViz?node-id=616-27218&p=f)**

[![MathViz Function Viewer](public/dev/progression/03-web-app/function-viewer-dark.jpg)](https://niels4.github.io/math-viz/#function-viewer)

## How it was built

The [developer pages](https://niels4.github.io/math-viz/#dev) document the five stages of the project:

| Step                                                                        | Summary                                                                                                                           |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| [01 Concept & Prototype](https://niels4.github.io/math-viz/#dev/concept)    | Six concept images, font and color test labs, six contrast-checked themes, and a React prototype for interactive behavior.        |
| [02 Figma & Anti-Jank](https://niels4.github.io/math-viz/#dev/figma)        | 13 design rounds in Figma merged into one final spec, paired with explicit rules to prevent layout shift and interaction jank.    |
| [03 Gemini Web App](https://niels4.github.io/math-viz/#dev/web-app)         | React, TypeScript, Jotai, and Canvas 2D implementation built from the spec and backed by automated cross-browser anti-jank tests. |
| [04 Mobile & Touch](https://niels4.github.io/math-viz/#dev/mobile)          | Dedicated portrait and landscape phone layouts, on-plane swipe tapes, pinch zoom, and iOS Safari touch guards.                    |
| [05 Native & Multi-Platform](https://niels4.github.io/math-viz/#dev/native) | Rust and SDL3 port built by a multi-agent swarm for macOS, Windows, Linux, WebAssembly, iOS, and Android.                         |

## Running locally

```sh
npm install
npm run dev
npm test
npm run test:run:browser
npm run build
```

## License

Licensed under the [MIT License](LICENSE).
