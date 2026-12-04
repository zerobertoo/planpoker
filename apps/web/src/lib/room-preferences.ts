import { DECKS, DEFAULT_DECK, type Deck } from '@sprintkit/shared'

const STORAGE_KEY = 'sprintkit:preferences'

export interface RoomPreferences {
  deck: Deck
  name: string
  // Kept as typed so the editor reopens exactly as the facilitator left it.
  customCards: string
}

const DEFAULT_PREFERENCES: RoomPreferences = { deck: DEFAULT_DECK, name: '', customCards: '' }

// Storage can be missing or throw (private windows, blocked site data): the form just starts empty.
export function loadRoomPreferences(): RoomPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFERENCES
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_PREFERENCES

    const deck = 'deck' in parsed ? DECKS.find((candidate) => candidate === parsed.deck) : undefined
    const name = 'name' in parsed && typeof parsed.name === 'string' ? parsed.name : ''
    const customCards =
      'customCards' in parsed && typeof parsed.customCards === 'string'
        ? parsed.customCards.slice(0, 200)
        : ''
    return { deck: deck ?? DEFAULT_DECK, name, customCards }
  } catch {
    return DEFAULT_PREFERENCES
  }
}

export function saveRoomPreferences(preferences: RoomPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  } catch {
    // The next visit simply starts from the defaults.
  }
}
