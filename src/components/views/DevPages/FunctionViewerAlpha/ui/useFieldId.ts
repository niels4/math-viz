import { createContext, useContext } from "react"

export const FieldIdContext = createContext<string | null>(null)

export const useFieldId = (): string | null => useContext(FieldIdContext)
