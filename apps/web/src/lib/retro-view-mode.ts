export type RetroViewMode = 'list' | 'canvas'

export const CANVAS_MIN_VIEWPORT_WIDTH = 800

const STORAGE_KEY = 'sprintkit:retro-view'

interface ViewStorage {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

/** A person's own choice always wins; with none, narrow screens get the list because arranging needs room. */
export function resolveRetroViewMode(
  chosen: RetroViewMode | null,
  viewportWidth: number,
): RetroViewMode {
  if (chosen) return chosen
  return viewportWidth >= CANVAS_MIN_VIEWPORT_WIDTH ? 'canvas' : 'list'
}

export function loadRetroViewMode(storage: ViewStorage): RetroViewMode | null {
  try {
    const stored = storage.getItem(STORAGE_KEY)
    return stored === 'list' || stored === 'canvas' ? stored : null
  } catch {
    return null
  }
}

export function saveRetroViewMode(storage: ViewStorage, mode: RetroViewMode): void {
  try {
    storage.setItem(STORAGE_KEY, mode)
  } catch {
    // The view is a convenience; a blocked storage just means it is not remembered.
  }
}
