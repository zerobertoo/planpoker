import type { RetroRoomView } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import { buildRetroMarkdown } from './retro-export.ts'

const labels = {
  title: 'Retro',
  anonymous: 'Anonymous',
  wantToTalk: (count: number) => `${count} want to talk`,
  song: 'Song',
}

function viewWith(authorName: string | null): RetroRoomView {
  return {
    id: 'room',
    kind: 'retro',
    locked: false,
    facilitatorId: 'p1',
    viewerId: 'p1',
    timer: null,
    participants: [],
    stage: 'writing',
    columns: [
      { id: 'a', title: 'Went well' },
      { id: 'b', title: 'Start' },
    ],
    cards: [
      {
        id: 'c1',
        column: 'a',
        text: 'Nice',
        authorName,
        mine: false,
        pickCount: 0,
        picked: false,
        stickers: [],
        x: 0,
        y: 0,
      },
    ],
    drafts: [],
    throwsEnabled: true,
    arrangeMode: 'facilitator',
    song: null,
  }
}

describe('buildRetroMarkdown', () => {
  it('prints the columns in order with their own titles', () => {
    const markdown = buildRetroMarkdown(viewWith('Bia'), labels)
    expect(markdown.indexOf('## Went well')).toBeLessThan(markdown.indexOf('## Start'))
  })

  it('prints the name only while the card shows it', () => {
    expect(buildRetroMarkdown(viewWith('Bia'), labels)).toContain('- Nice (Bia)')
    const hidden = buildRetroMarkdown(viewWith(null), labels)
    expect(hidden).toContain('- Nice (Anonymous)')
    expect(hidden).not.toContain('Bia')
  })
})
