export type NumberFormatter = (n: number) => string

export const formatTime: NumberFormatter = (timeMs: number): string => {
  const now = new Date(timeMs)
  return now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
}

export const formatFixed = (precision: number, n: number): string => n.toFixed(precision)

// Mathematical minus (U+2212), not the hyphen-minus on keyboards.
export const MINUS = "−"

export const formatNumber = (v: number): string => {
  const digits = Math.abs(v).toFixed(2)
  return v < 0 && digits !== "0.00" ? MINUS + digits : digits
}

export const formatChange = (v: number): string => {
  const text = formatNumber(v)
  return v > 0 && text !== "0.00" ? `+${text}` : text
}

export const parseNumber = (text: string): number | null => {
  const s = text.trim().replaceAll(MINUS, "-")
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) {
    return null
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export const slugToLabel = (slug: string): string => {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}
