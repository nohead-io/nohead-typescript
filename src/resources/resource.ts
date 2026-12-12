import type { Core } from "../core.ts"

export abstract class Resource {
  protected readonly core: Core

  constructor(core: Core) {
    this.core = core
  }
}

/** A filter on one value or on any of several: `x` or `{ in: [x, y] }`. */
export function oneOrIn<T>(value: T | readonly T[] | undefined) {
  return Array.isArray(value)
    ? { in: value as readonly T[] }
    : (value as T | undefined)
}
