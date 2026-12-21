import { CtaLink, PhasePage, Shot } from "./DevPage"
import { native, progression, rustAppPage, rustRepoPage } from "./phases"

import style from "./DevPages.module.css"

const shot = (file: string) => progression(`06-native/${file}`)

const desktopAndWebShots = [
  {
    image: "macos-dark.jpg",
    alt: "Native macOS ARM64 Rust and SDL3 build of MathViz in Electric Cyan plotting a transformed cubic curve",
    title: "macOS ARM64 (Metal GPU)",
    text: "Static SDL3 release binary (4.2 MB) rendering antialiased fringe vectors, stacked fractions, and all six themes natively over Metal.",
  },
  {
    image: "windows-light.jpg",
    alt: "Native Windows 11 ARM64 Rust and SDL3 build of MathViz in Educational Warm light theme plotting a transformed sine wave",
    title: "Windows 11 ARM64 (D3D11 / WARP)",
    text: "Built natively on an ARM64 Windows VM with Clang and Ninja, matching Educational Warm light-theme shadows and the ≈ symbol fallback.",
  },
  {
    image: "linux-dark.jpg",
    alt: "Native Debian 13 ARM64 Linux Rust and SDL3 build of MathViz rendered via Xvfb and Mesa OpenGL",
    title: "Linux ARM64 (OpenGL)",
    text: "Built and tested natively on a Debian 13 ARM64 VM, verified headless under Xvfb and Mesa llvmpipe OpenGL with full subpixel antialiasing.",
  },
  {
    image: "web-wasm.jpg",
    alt: "Rust and SDL3 WebAssembly build running in Chromium WebGL2 with URL hash state loaded in Arctic Ice",
    title: "WebAssembly (Emscripten + WebGL2)",
    text: "Compiles the same Rust workspace to wasm32-unknown-emscripten (~1.04 MiB gzipped) with a tiny JS bridge for URL hash routing and OS theme sync.",
  },
] as const

const mobileEmulatorShots = [
  {
    image: "ios-simulator.jpg",
    alt: "MathViz Rust and SDL3 native iOS app running edge-to-edge on an iPhone 17 Pro Simulator with Dynamic Island safe-area padding",
    title: "iOS Simulator (iPhone 17 Pro)",
    text: "Static Rust library linked with SDL3 via XcodeGen (UILaunchScreen), opening directly into the mobile layout with Dynamic Island safe-area insets and automatic OS theme sync.",
  },
  {
    image: "android-emulator.jpg",
    alt: "MathViz Rust and SDL3 native Android app running on an arm64-v8a Android Emulator showing the mobile layout view",
    title: "Android Emulator (arm64-v8a)",
    text: "Built with cargo-ndk and NDK r28 (16 KB ELF page alignment) dynamically linked against libSDL3.so inside SDLActivity, verified zero-crash on a headless Android 15 emulator.",
  },
] as const

const architecture = [
  {
    area: "Workspace",
    title: "Sans-IO Rust core & thin FFI shell",
    text: "Eight crates separate pure math, OKLCH themes, text shaping, vector tessellation, and UI state (unsafe_code = forbid) from one thin sdl3-sys shell crate enforcing strict RAII drop order and abort-on-panic FFI guards.",
  },
  {
    area: "Vector graphics",
    title: "Safe-Rust fringe over SDL_RenderGeometry",
    text: "A custom safe-Rust tessellator generates inset cores and 1 px alpha fringes with sub-pixel hairline attenuation, keeping translucent dashed curves seamless at 120 fps across every SDL_Renderer backend.",
  },
  {
    area: "Layout & text",
    title: "Taffy Flexbox/Grid & Swash font atlas",
    text: "Pure-Rust taffy reproduces desktop, portrait, and landscape grids while swash shapes and rasterizes all nine embedded MathViz variable fonts into one dynamic glyph atlas with zero FreeType cross-compile overhead.",
  },
  {
    area: "Color parity",
    title: "OKLCH gamut mapping in gamma space",
    text: "All six theme palettes map from exact CSS Color 4 oklch tokens into SDL_COLORSPACE_SRGB so glyph coverage, drop shadows, and antialiased fringes blend identically to the React Canvas 2D build.",
  },
  {
    area: "Orchestration",
    title: "Research-driven multi-model swarm",
    text: "A deep research pass shaped five Rust agent skills, fail-closed hooks, and a multi-model workflow: Neon coordinated parallel Helium crate builders and six-platform runners while Carbon ran adversarial plan and FFI audits.",
  },
  {
    area: "Verification",
    title: "Six targets built & inspected in parallel",
    text: "Selective clippy -D warnings, 75 isolated nextest and proptest checks, cargo-deny crate bans, headless Metal self-tests, and simultaneous screenshots across desktop, WebGL2, VMs, iOS Simulator, and Android Emulator.",
  },
] as const

export const NativePhase = () => {
  return (
    <PhasePage
      phase={native}
      lede="With the web app and mobile layouts locked in as a working specification, I set up a dedicated Rust coding agent and multi-model swarm to rebuild MathViz from scratch in Rust and SDL3. One shared codebase now ships native binaries for macOS, Windows, Linux, iOS, and Android alongside a WebAssembly build."
    >
      <h2 className={style.heading}>Desktop & WebAssembly builds</h2>
      <p className={style.sub}>
        Desktop and web targets render the full Welcome screen, desktop Function Viewer, six-theme Settings
        popover, and live responsive mobile breakpoints. Each screenshot below was captured directly from its
        native build or headless Chromium WebGL2 run. Click any screen for full size.
      </p>
      <div className={style.grid_two}>
        {desktopAndWebShots.map((item) => (
          <Shot key={item.image} image={shot(item.image)} alt={item.alt} title={item.title}>
            {item.text}
          </Shot>
        ))}
      </div>

      <h2 className={style.heading}>iOS Simulator & Android Emulator</h2>
      <p className={style.sub}>
        Native mobile builds boot straight into the dedicated mobile layout from Step 4, adapting between
        portrait and landscape orientations while respecting hardware safe areas and OS light/dark mode.
      </p>
      <div className={style.grid_two}>
        {mobileEmulatorShots.map((item) => (
          <Shot key={item.image} image={shot(item.image)} alt={item.alt} title={item.title}>
            {item.text}
          </Shot>
        ))}
      </div>

      <h2 className={style.heading}>Rust + SDL3 architecture & multi-agent workflow</h2>
      <p className={style.sub}>
        Before writing application code, a research agent audited 2026 Rust LLM failure modes, SDL3
        cross-compilation traps, and 2D vector libraries, turning those findings into workspace lints,
        progressive Rust skills, and an adversarial plan review before the swarm fanned out.
      </p>
      <div className={style.grid}>
        {architecture.map((item) => (
          <div key={item.title} className={style.pick}>
            <span className={style.label}>{item.area}</span>
            <b className={style.caption_title}>{item.title}</b>
            <span className={style.muted}>{item.text}</span>
          </div>
        ))}
      </div>

      <h2 className={style.heading}>Try the Rust + WebAssembly build</h2>
      <figure className={`${style.feature} ${style.shot}`}>
        <a href={rustAppPage} target="_blank" rel="noreferrer">
          <img
            src={shot("web-welcome.jpg")}
            alt="The MathViz Rust and SDL3 Welcome screen running in WebAssembly with ambient glows and an animated parabola"
            loading="lazy"
          />
        </a>
        <figcaption className={style.caption}>
          <b className={style.caption_title}>MathViz in Rust, SDL3, and WebAssembly</b>
          The live browser build compiles the same Rust workspace and SDL3 renderer to WebAssembly via
          Emscripten.{" "}
          <a href={rustAppPage} target="_blank" rel="noreferrer">
            Open the Rust + WASM app
          </a>{" "}
          or inspect{" "}
          <a href={rustRepoPage} target="_blank" rel="noreferrer">
            math-viz-rust on GitHub
          </a>
          .
        </figcaption>
      </figure>
      <CtaLink phase={native} href={rustRepoPage}>
        View math-viz-rust on GitHub
      </CtaLink>
    </PhasePage>
  )
}
