import type { RetroLiveFrame } from '@sprintkit/shared'

type Listener = (frame: RetroLiveFrame) => void

/**
 * Live frames come in at 10 Hz and only matter for the next paint, so they bypass the store: a
 * listener updates its own elements directly and no React tree re-renders because of them.
 */
export class RetroLiveBus {
  private readonly listeners = new Set<Listener>()

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  publish(frame: RetroLiveFrame): void {
    for (const listener of this.listeners) listener(frame)
  }
}
