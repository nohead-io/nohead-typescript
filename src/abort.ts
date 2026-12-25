/**
 * What `reading` gives, or a rejection with the signal's reason as soon as it
 * aborts: a fetch may leave a body's text pending, or give it all the same.
 */
export async function untilAborted<T>(
  reading: Promise<T>,
  signal: AbortSignal
): Promise<T> {
  let stop!: () => void
  const aborted = new Promise<void>((resolve) => (stop = resolve))
  if (signal.aborted) stop()
  signal.addEventListener("abort", stop, { once: true })
  try {
    const value = await Promise.race([aborted, reading])
    // Asked first: signals of older React Natives don't have the method.
    if (signal.aborted) signal.throwIfAborted()
    return value as T
  } finally {
    signal.removeEventListener("abort", stop)
  }
}
