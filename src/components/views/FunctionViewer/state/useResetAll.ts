import { useSetAtom } from "jotai"

import { jumpsAtom } from "./state.ts"
import { useReset } from "./useReset.ts"

export const useResetAll = (): { changed: boolean; resetAll: () => void } => {
  const resets = [useReset("a"), useReset("k"), useReset("b"), useReset("h")]
  const setJumps = useSetAtom(jumpsAtom)

  const changed = resets.some((r) => r.changed)

  const resetAll = () => {
    setJumps(resets.map((r) => r.jump))
    resets.forEach((r) => r.reset())
  }

  return { changed, resetAll }
}
