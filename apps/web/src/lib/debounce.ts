export interface Debouncer<Args extends unknown[]> {
  run: (...args: Args) => void
  cancel: () => void
}

export function createDebouncer<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delayMs: number,
): Debouncer<Args> {
  let timer: ReturnType<typeof setTimeout> | undefined

  function cancel() {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }

  function run(...args: Args) {
    cancel()
    timer = setTimeout(() => {
      timer = undefined
      callback(...args)
    }, delayMs)
  }

  return { run, cancel }
}
