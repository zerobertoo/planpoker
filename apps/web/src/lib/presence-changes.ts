import type { BaseParticipantView } from '@sprintkit/shared'

export interface PresenceChange {
  id: string
  name: string
  kind: 'joined' | 'left'
}

/**
 * Compares two consecutive participant lists and says who arrived or went away.
 *
 * @param previous - the list from the last view, or null for the first one (nothing is announced then)
 * @param current - the list from the new view
 * @param viewerId - the person looking, who is never announced to themselves
 */
export function presenceChanges(
  previous: readonly BaseParticipantView[] | null,
  current: readonly BaseParticipantView[],
  viewerId: string,
): PresenceChange[] {
  if (!previous) return []

  const wasHere = new Map(previous.map((person) => [person.id, person.connected]))
  const changes: PresenceChange[] = []

  for (const person of current) {
    if (person.id === viewerId) continue
    const before = wasHere.get(person.id)
    if (person.connected && !before) {
      changes.push({ id: person.id, name: person.name, kind: 'joined' })
    } else if (!person.connected && before) {
      changes.push({ id: person.id, name: person.name, kind: 'left' })
    }
  }

  const stillListed = new Set(current.map((person) => person.id))
  for (const person of previous) {
    if (person.id === viewerId || stillListed.has(person.id) || !person.connected) continue
    changes.push({ id: person.id, name: person.name, kind: 'left' })
  }

  return changes
}
