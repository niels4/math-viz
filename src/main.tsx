import "#src/style/global.css"
import { StrictMode, useEffect } from "react"
import { createRoot } from "react-dom/client"

import { useAppTheme } from "#src/state/useAppTheme"

import styleVars from "#src/style/style_vars.module.css"

export function Root() {
  const { themeClass } = useAppTheme()

  useEffect(() => {
    document.body.className = `${themeClass} ${styleVars["style_vars"] ?? ""}`
  }, [themeClass])

  return (
    <StrictMode>
      <div data-testid="root-view" />
    </StrictMode>
  )
}

const rootElement = document.getElementById("root")
if (rootElement) {
  createRoot(rootElement).render(<Root />)
}
