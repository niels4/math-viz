import type { ComponentType } from "react"

import { useRoute } from "./router-hooks"

export type RoutesObject = Record<string, ComponentType>

const NotFoundPlaceholder = () => (
  <div data-testid="placeholder-error-view">
    <h1>Error</h1>
    <p>Page not found</p>
  </div>
)

export const Router = ({ routes }: { routes: RoutesObject }) => {
  const route = useRoute()

  const page = Object.hasOwn(routes, route) ? routes[route] : undefined
  const CurrentPage = page ?? routes["_not_found"] ?? NotFoundPlaceholder

  return <CurrentPage />
}
