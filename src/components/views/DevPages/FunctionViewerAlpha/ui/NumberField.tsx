import { useId, useState } from "react"

import { useFieldId } from "./useFieldId.ts"

import fieldStyles from "./TextField.module.css"

type Buffer = {
  text: string
  base: number
}

export function NumberField({
  id,
  value,
  onChange,
  testId,
}: {
  id?: string
  value: number
  onChange: (next: number) => void
  testId: string
}) {
  const fieldId = useFieldId()
  const autoId = useId()
  const resolvedId = id ?? fieldId ?? autoId
  const [buffer, setBuffer] = useState<Buffer | null>(null)
  const shown = buffer !== null && buffer.base === value ? buffer.text : String(value)

  const handleChange = (next: string) => {
    const parsed = next.trim() === "" ? Number.NaN : Number(next)
    if (Number.isFinite(parsed)) {
      setBuffer({ text: next, base: parsed })
      onChange(parsed)
    } else {
      setBuffer({ text: next, base: value })
    }
  }

  return (
    <input
      id={resolvedId}
      inputMode="decimal"
      autoComplete="off"
      data-testid={testId}
      value={shown}
      onChange={(event) => handleChange(event.currentTarget.value)}
      onBlur={() => setBuffer(null)}
      className={fieldStyles.field}
    />
  )
}
