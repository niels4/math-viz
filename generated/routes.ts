import _not_found$0 from "#src/pages/_not_found.page.tsx"
import _root$1 from "#src/pages/_root.page.tsx"
import dev$2 from "#src/pages/dev.page.tsx"
import concept$3 from "#src/pages/dev/concept.page.tsx"
import figma$4 from "#src/pages/dev/figma.page.tsx"
import mobile$5 from "#src/pages/dev/mobile.page.tsx"
import native$6 from "#src/pages/dev/native.page.tsx"
import web_app$7 from "#src/pages/dev/web-app.page.tsx"
import function_viewer$8 from "#src/pages/function-viewer.page.tsx"

const routes = {
  _not_found: _not_found$0,
  "": _root$1,
  dev: dev$2,
  "dev/concept": concept$3,
  "dev/figma": figma$4,
  "dev/mobile": mobile$5,
  "dev/native": native$6,
  "dev/web-app": web_app$7,
  "function-viewer": function_viewer$8,
} as const

export default routes
