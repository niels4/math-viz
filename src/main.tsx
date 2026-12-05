import "#src/style/global.css"
import { StrictMode, useEffect } from "react"
import { createRoot } from "react-dom/client"

import routes from "#generated/routes.ts"
import { Router } from "#src/components/router/Router.tsx"
import { useAppTheme } from "#src/state/useAppTheme"

import styleVars from "#src/style/style_vars.module.css"

export function Root() {
  const { themeClass } = useAppTheme()

  useEffect(() => {
    document.body.className = `${themeClass} ${styleVars.style_vars ?? ""}`.trim()
  }, [themeClass])

  return (
    <StrictMode>
      <Router routes={routes} />
    </StrictMode>
  )
}

const rootElement = document.getElementById("root")
if (rootElement) {
  createRoot(rootElement).render(<Root />)
}
