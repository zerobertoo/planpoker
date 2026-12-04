import type { RetroRoomView } from '@sprintkit/shared'
import { describe, expect, it } from 'vitest'
import { buildRetroMarkdown } from './retro-export.ts'

const labels = {
  title: 'Retro',
  anonymous: 'Anonymous',
  wantToTalk: (count: number) => `${count} want to talk`,
  song: 'Song',
  topics: 'Topics',
  untitledTopic: 'Untitled group',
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
        groupId: null,
      },
    ],
    groups: [],
    drafts: [],
    throwsEnabled: true,
    arrangeMode: 'facilitator',
    cursorsEnabled: true,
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

  it('lists the groups as topics with their cards, and leaves the section out without groups', () => {
    expect(buildRetroMarkdown(viewWith(null), labels)).not.toContain('## Topics')
    const view = viewWith(null)
    const second = { ...view.cards[0], id: 'c2', text: 'Smooth deploys', groupId: 'g1' }
    const grouped: RetroRoomView = {
      ...view,
      cards: [{ ...view.cards[0], groupId: 'g1' }, second] as RetroRoomView['cards'],
      groups: [
        { id: 'g1', title: 'Deploys', x: 0, y: 0 },
        { id: 'g2', title: '', x: 1, y: 1 },
      ],
    }
    const markdown = buildRetroMarkdown(grouped, labels)
    expect(markdown).toContain('## Topics')
    expect(markdown).toContain('### Deploys')
    expect(markdown).toContain('- Smooth deploys (Anonymous)')
    expect(markdown).not.toContain('### Untitled group')
  })
})
