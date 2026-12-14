export const FUNCTION_SLUGS = ["x1", "x2", "x3", "sinx"] as const
export type FunctionSlug = (typeof FUNCTION_SLUGS)[number]

export const isFunctionSlug = (raw: string): raw is FunctionSlug =>
  (FUNCTION_SLUGS as readonly string[]).includes(raw)

export const baseFunctions: Record<FunctionSlug, (x: number) => number> = {
  x1: (x) => x,
  x2: (x) => x * x,
  x3: (x) => x * x * x,
  sinx: Math.sin,
}

export const unitX: Record<FunctionSlug, number> = {
  x1: 1,
  x2: 1,
  x3: 1,
  sinx: Math.PI / 2,
}
