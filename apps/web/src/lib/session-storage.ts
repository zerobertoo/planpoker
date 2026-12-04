export interface StoredSession {
  participantId: string
  token: string
  name: string
}

const storageKey = (roomId: string) => `sprintkit:session:${roomId}`

// Storage can be missing or throw (private windows, blocked site data): the app must still work without it.
export function loadSession(roomId: string): StoredSession | null {
  try {
    const raw = localStorage.getItem(storageKey(roomId))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'participantId' in parsed &&
      'token' in parsed &&
      'name' in parsed &&
      typeof parsed.participantId === 'string' &&
      typeof parsed.token === 'string' &&
      typeof parsed.name === 'string'
    ) {
      return { participantId: parsed.participantId, token: parsed.token, name: parsed.name }
    }
    return null
  } catch {
    return null
  }
}

export function saveSession(roomId: string, session: StoredSession): void {
  try {
    localStorage.setItem(storageKey(roomId), JSON.stringify(session))
  } catch {
    // Without storage the participant simply has to rejoin after a reload.
  }
}

export function clearSession(roomId: string): void {
  try {
    localStorage.removeItem(storageKey(roomId))
  } catch {
    // Nothing to clean up when storage is unavailable.
  }
}
