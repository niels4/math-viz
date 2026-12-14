import { useState, type ReactNode } from "react"

import {
  createLocalFunctionViewerParams,
  FunctionViewerParamsContext,
  type FunctionViewerParams,
  type InitialFunctionViewerValues,
} from "./paramsContext"

export const FunctionViewerParamsProvider = ({
  params,
  initial,
  children,
}: {
  params?: FunctionViewerParams | undefined
  initial?: InitialFunctionViewerValues | undefined
  children: ReactNode
}) => {
  const [fallback] = useState(() => createLocalFunctionViewerParams(initial))
  return (
    <FunctionViewerParamsContext.Provider value={params ?? fallback}>
      {children}
    </FunctionViewerParamsContext.Provider>
  )
}
