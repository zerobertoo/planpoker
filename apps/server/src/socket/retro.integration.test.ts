import type {
  Ack,
  ClientToServerEvents,
  RetroRoomView,
  ServerToClientEvents,
  Session,
} from '@sprintkit/shared'
import { io as connect, type Socket } from 'socket.io-client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildApp } from '../app.ts'

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>

class RetroClient {
  readonly states: RetroRoomView[] = []
  readonly raw: string[] = []
  session: Session | null = null
  readonly socket: ClientSocket

  private constructor(socket: ClientSocket) {
    this.socket = socket
    socket.on('room:state', (view) => {
      this.raw.push(JSON.stringify(view))
      if (view.kind === 'retro') this.states.push(view)
    })
  }

  static async connect(url: string): Promise<RetroClient> {
    const socket: ClientSocket = connect(url, { transports: ['websocket'], forceNew: true })
    const client = new RetroClient(socket)
    await new Promise<void>((resolve) => socket.once('connect', () => resolve()))
    return client
  }

  async createRetro(name: string, columns?: string[]) {
    const result = await this.socket.emitWithAck('room:create', { name, kind: 'retro', columns })
    if (result.ok) this.session = result.data
    return result
  }

  async joinRoom(roomId: string, name: string) {
    const result = await this.socket.emitWithAck('room:join', { roomId, name })
    if (result.ok) this.session = result.data
    return result
  }

  columnId(index: number): string {
    const column = this.latest.columns[index]
    if (!column) throw new Error(`No column at index ${index}`)
    return column.id
  }

  addCard(columnIndex: number, text: string, anonymous: boolean): Promise<Ack> {
    return this.socket.emitWithAck('retro:card:add', {
      column: this.columnId(columnIndex),
      text,
      anonymous,
    })
  }

  typeDraft(columnIndex: number, text: string, anonymous = true): Promise<Ack> {
    return this.socket.emitWithAck('retro:draft:update', {
      column: this.columnId(columnIndex),
      text,
      anonymous,
    })
  }

  clearDraft(columnIndex: number): Promise<Ack> {
    return this.socket.emitWithAck('retro:draft:clear', { column: this.columnId(columnIndex) })
  }

  addCardWithoutChoice(columnIndex: number, text: string): Promise<Ack> {
    return this.socket.emitWithAck('retro:card:add', { column: this.columnId(columnIndex), text })
  }

  setVisibility(cardId: string, anonymous: boolean): Promise<Ack> {
    return this.socket.emitWithAck('retro:card:visibility', { cardId, anonymous })
  }

  addColumn(title: string): Promise<Ack> {
    return this.socket.emitWithAck('retro:column:add', { title })
  }

  renameColumn(columnId: string, title: string): Promise<Ack> {
    return this.socket.emitWithAck('retro:column:rename', { columnId, title })
  }

  moveColumn(columnId: string, toIndex: number): Promise<Ack> {
    return this.socket.emitWithAck('retro:column:move', { columnId, toIndex })
  }

  removeColumn(columnId: string): Promise<Ack> {
    return this.socket.emitWithAck('retro:column:remove', { columnId })
  }

  setStage(stage: 'writing' | 'discussing'): Promise<Ack> {
    return this.socket.emitWithAck('retro:stage:set', { stage })
  }

  pick(cardId: string, picked: boolean): Promise<Ack> {
    return this.socket.emitWithAck('retro:pick', { cardId, picked })
  }

  get latest(): RetroRoomView {
    const view = this.states.at(-1)
    if (!view) throw new Error('No retro state received yet')
    return view
  }
}

const openClients: RetroClient[] = []
const openApps: Array<ReturnType<typeof buildApp>> = []

async function startServer() {
  const server = buildApp({ maintenanceIntervalMs: 0 })
  openApps.push(server)
  await server.app.listen({ port: 0, host: '127.0.0.1' })
  const address = server.app.server.address()
  if (!address || typeof address === 'string') throw new Error('Server has no TCP address')
  const url = `http://127.0.0.1:${address.port}`
  return {
    async connectClient() {
      const client = await RetroClient.connect(url)
      openClients.push(client)
      return client
    },
  }
}

afterEach(async () => {
  for (const client of openClients.splice(0)) client.socket.disconnect()
  for (const server of openApps.splice(0)) await server.app.close()
})

async function twoPeopleInARetro() {
  const server = await startServer()
  const ana = await server.connectClient()
  const bia = await server.connectClient()
  await ana.createRetro('Ana')
  await bia.joinRoom(ana.session?.roomId ?? '', 'Bia')
  return { server, ana, bia }
}

describe('retrospective room', () => {
  it('shows a new card to everyone as soon as it is written', async () => {
    const { ana, bia } = await twoPeopleInARetro()

    expect((await bia.addCard(0, 'Great teamwork', false)).ok).toBe(true)

    await vi.waitFor(() => {
      expect(ana.latest.cards.map(({ text }) => text)).toEqual(['Great teamwork'])
    })
    expect(ana.latest.cards[0]).toMatchObject({
      authorName: 'Bia',
      mine: false,
      column: ana.columnId(0),
    })
  })

  it('creates the room with the column titles it was given, in order', async () => {
    const server = await startServer()
    const ana = await server.connectClient()
    await ana.createRetro('Ana', ['Start', 'Stop', 'Continue'])

    await vi.waitFor(() => {
      expect(ana.latest.columns.map(({ title }) => title)).toEqual(['Start', 'Stop', 'Continue'])
    })
    expect(new Set(ana.latest.columns.map(({ id }) => id)).size).toBe(3)
  })

  it('falls back to two default columns when none are given', async () => {
    const { ana } = await twoPeopleInARetro()
    expect(ana.latest.columns.map(({ title }) => title)).toEqual(['Went well', 'Could improve'])
  })

  it('lets the facilitator add, rename, move and remove columns, and everyone sees it', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    const goodId = ana.columnId(0)

    expect((await ana.addColumn('Kudos')).ok).toBe(true)
    await vi.waitFor(() => expect(bia.latest.columns).toHaveLength(3))
    expect(bia.latest.columns.at(-1)?.title).toBe('Kudos')

    expect((await ana.renameColumn(goodId, 'Wins')).ok).toBe(true)
    await vi.waitFor(() => expect(bia.latest.columns[0]?.title).toBe('Wins'))
    expect(bia.latest.columns[0]?.id).toBe(goodId)

    expect((await ana.moveColumn(goodId, 2)).ok).toBe(true)
    await vi.waitFor(() => expect(bia.latest.columns.at(-1)?.id).toBe(goodId))

    expect((await ana.removeColumn(goodId)).ok).toBe(true)
    await vi.waitFor(() => expect(bia.latest.columns).toHaveLength(2))
  })

  it('refuses column edits from anyone but the facilitator', async () => {
    const { bia } = await twoPeopleInARetro()
    const columnId = bia.columnId(0)

    expect(await bia.addColumn('Nope')).toEqual({ ok: false, error: 'FORBIDDEN' })
    expect(await bia.renameColumn(columnId, 'Nope')).toEqual({ ok: false, error: 'FORBIDDEN' })
    expect(await bia.moveColumn(columnId, 1)).toEqual({ ok: false, error: 'FORBIDDEN' })
    expect(await bia.removeColumn(columnId)).toEqual({ ok: false, error: 'FORBIDDEN' })
  })

  it('takes the cards of a removed column away from everyone', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    expect((await bia.addCard(0, 'Will vanish', false)).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.cards).toHaveLength(1))

    expect((await ana.removeColumn(ana.columnId(0))).ok).toBe(true)
    await vi.waitFor(() => expect(bia.latest.cards).toHaveLength(0))
  })

  it('makes a card anonymous when the author does not say otherwise', async () => {
    const { ana, bia } = await twoPeopleInARetro()

    expect((await bia.addCardWithoutChoice(0, 'No choice made')).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.cards).toHaveLength(1))
    expect(ana.latest.cards[0]?.authorName).toBeNull()
  })

  it('lets the author reveal and hide the name later, and nobody else', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.addCardWithoutChoice(0, 'Mine')
    await vi.waitFor(() => expect(ana.latest.cards).toHaveLength(1))
    const cardId = ana.latest.cards[0]?.id ?? ''

    expect(await ana.setVisibility(cardId, false)).toEqual({ ok: false, error: 'FORBIDDEN' })

    expect((await bia.setVisibility(cardId, false)).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.cards[0]?.authorName).toBe('Bia'))

    expect((await bia.setVisibility(cardId, true)).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.cards[0]?.authorName).toBeNull())
  })

  it('never sends the author again once the card is hidden after a reveal', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.addCard(0, 'Changed my mind', false)
    await vi.waitFor(() => expect(ana.latest.cards).toHaveLength(1))
    const cardId = ana.latest.cards[0]?.id ?? ''

    expect((await bia.setVisibility(cardId, true)).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.cards[0]?.authorName).toBeNull())

    // The participant list is public by design; only the card itself must not point to its author.
    const serializedCard = JSON.stringify(ana.latest.cards[0])
    expect(serializedCard).not.toContain('Bia')
    expect(serializedCard).not.toContain(bia.session?.participantId ?? 'no-id')
    expect(serializedCard).not.toContain('authorId')
  })

  it('shows what someone is typing to the others, then turns it into a card', async () => {
    const { ana, bia } = await twoPeopleInARetro()

    expect((await bia.typeDraft(0, 'Great te', false)).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.drafts).toHaveLength(1))
    expect(ana.latest.drafts[0]).toMatchObject({ text: 'Great te', authorName: 'Bia', mine: false })
    expect(bia.latest.drafts[0]?.mine).toBe(true)

    expect((await bia.typeDraft(0, 'Great teamwork', false)).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.drafts[0]?.text).toBe('Great teamwork'))

    expect((await bia.addCardWithoutChoice(0, 'Great teamwork')).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.cards).toHaveLength(1))
    expect(ana.latest.drafts).toEqual([])
    expect(ana.latest.cards[0]?.authorName).toBe('Bia')
  })

  it('hides a draft that was emptied or cleared', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.typeDraft(0, 'Oops')
    await vi.waitFor(() => expect(ana.latest.drafts).toHaveLength(1))

    expect((await bia.typeDraft(0, '')).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.drafts).toEqual([]))

    await bia.typeDraft(0, 'Again')
    await vi.waitFor(() => expect(ana.latest.drafts).toHaveLength(1))
    expect((await bia.clearDraft(1)).ok).toBe(true)
    expect(ana.latest.drafts).toHaveLength(1)
    expect((await bia.clearDraft(0)).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.drafts).toEqual([]))
  })

  it('does not send the room again when a draft event changes nothing', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.typeDraft(0, 'Steady')
    await vi.waitFor(() => expect(ana.latest.drafts).toHaveLength(1))
    const framesBefore = ana.raw.length

    expect((await bia.typeDraft(0, 'Steady')).ok).toBe(true)
    expect((await bia.clearDraft(1)).ok).toBe(true)
    // A real change goes out right after the no-ops; the frames in between are the ones that must not exist.
    await ana.addColumn('Round trip')
    await vi.waitFor(() => expect(ana.latest.columns).toHaveLength(3))

    expect(ana.raw.length - framesBefore).toBe(1)
  })

  it('gives a draft a new id when its name choice changes, so a shown name cannot be followed', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.typeDraft(0, 'Thinking', false)
    await vi.waitFor(() => expect(ana.latest.drafts[0]?.authorName).toBe('Bia'))
    const namedId = ana.latest.drafts[0]?.id

    await bia.typeDraft(0, 'Thinking', true)
    await vi.waitFor(() => expect(ana.latest.drafts[0]?.authorName).toBeNull())
    expect(ana.latest.drafts[0]?.id).not.toBe(namedId)
  })

  it('never tells anyone who is typing an anonymous draft', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.typeDraft(0, 'Quiet thought', true)
    await vi.waitFor(() => expect(ana.latest.drafts).toHaveLength(1))

    const serializedDrafts = JSON.stringify(ana.latest.drafts)
    expect(ana.latest.drafts[0]?.authorName).toBeNull()
    expect(serializedDrafts).not.toContain('Bia')
    expect(serializedDrafts).not.toContain(bia.session?.participantId ?? 'no-id')
    expect(serializedDrafts).not.toContain('authorId')
  })

  it('drops drafts when the discussion starts', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.typeDraft(0, 'Not finished')
    await vi.waitFor(() => expect(ana.latest.drafts).toHaveLength(1))

    expect((await ana.setStage('discussing')).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.drafts).toEqual([]))
    expect(await bia.typeDraft(0, 'Too late')).toEqual({ ok: false, error: 'INVALID_PHASE' })
  })

  it('drops the draft of a person who closes the tab while typing', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.typeDraft(0, 'Left mid-sentence')
    await vi.waitFor(() => expect(ana.latest.drafts).toHaveLength(1))

    bia.socket.disconnect()
    await vi.waitFor(() => expect(ana.latest.drafts).toEqual([]))
  })

  it('drops the draft of a person who is removed, and of a removed column', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.typeDraft(0, 'From Bia')
    await ana.typeDraft(1, 'From Ana')
    await vi.waitFor(() => expect(ana.latest.drafts).toHaveLength(2))

    expect((await ana.removeColumn(ana.columnId(1))).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.drafts.map(({ text }) => text)).toEqual(['From Bia']))

    const biaId = bia.session?.participantId ?? ''
    expect((await ana.socket.emitWithAck('participant:remove', { participantId: biaId })).ok).toBe(
      true,
    )
    await vi.waitFor(() => expect(ana.latest.drafts).toEqual([]))
  })

  it('refuses a draft for a column that is gone', async () => {
    const { bia } = await twoPeopleInARetro()
    const result = await bia.socket.emitWithAck('retro:draft:update', {
      column: 'not-a-column',
      text: 'x',
      anonymous: true,
    })
    expect(result).toEqual({ ok: false, error: 'INVALID_PAYLOAD' })
  })

  it('lets a fast typist keep typing without losing the right to send the card', async () => {
    const { ana, bia } = await twoPeopleInARetro()

    for (let length = 1; length <= 100; length++) {
      expect((await bia.typeDraft(0, 'x'.repeat(Math.min(length, 140)))).ok).toBe(true)
    }
    expect((await bia.addCardWithoutChoice(0, 'Finally sent')).ok).toBe(true)
    await vi.waitFor(() =>
      expect(ana.latest.cards.map(({ text }) => text)).toEqual(['Finally sent']),
    )
  })

  it('refuses a column list that is empty or has more than six columns', async () => {
    const server = await startServer()
    const ana = await server.connectClient()
    expect(await ana.createRetro('Ana', [])).toEqual({ ok: false, error: 'INVALID_PAYLOAD' })
    expect(await ana.createRetro('Ana', ['1', '2', '3', '4', '5', '6', '7'])).toEqual({
      ok: false,
      error: 'INVALID_PAYLOAD',
    })
  })

  it('never sends the author of an anonymous card to anyone else', async () => {
    const { ana, bia } = await twoPeopleInARetro()

    expect((await bia.addCard(1, 'Too many meetings', true)).ok).toBe(true)
    await vi.waitFor(() => expect(ana.latest.cards).toHaveLength(1))

    const seenByAna = ana.latest.cards[0]
    expect(seenByAna?.authorName).toBeNull()
    expect(seenByAna?.mine).toBe(false)

    // Every frame the other client ever received, not just the latest state. Bia is a public
    // participant, so her name may appear in the participants list; it must not appear on the card.
    const biaId = bia.session?.participantId ?? 'no-id'
    for (const frame of ana.raw) {
      expect(frame).not.toContain('authorId')
      expect(frame).not.toContain(bia.session?.token ?? 'no-token')

      const cards = (JSON.parse(frame) as { cards: unknown[] }).cards
      const serializedCards = JSON.stringify(cards)
      expect(serializedCards).not.toContain('Bia')
      expect(serializedCards).not.toContain(biaId)
    }
  })

  it('still lets the author of an anonymous card recognize it as theirs', async () => {
    const { bia } = await twoPeopleInARetro()
    await bia.addCard(1, 'Too many meetings', true)

    await vi.waitFor(() => expect(bia.latest.cards[0]?.mine).toBe(true))
    expect(bia.latest.cards[0]?.authorName).toBeNull()
  })

  it('counts who wants to talk about a card, in the discussion stage only', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.addCard(0, 'Fast reviews', false)
    await vi.waitFor(() => expect(ana.latest.cards).toHaveLength(1))
    const cardId = ana.latest.cards[0]?.id ?? ''

    expect(await ana.pick(cardId, true)).toEqual({ ok: false, error: 'INVALID_PHASE' })

    expect((await ana.setStage('discussing')).ok).toBe(true)
    expect((await ana.pick(cardId, true)).ok).toBe(true)
    expect((await bia.pick(cardId, true)).ok).toBe(true)

    await vi.waitFor(() => {
      expect(ana.latest.cards[0]).toMatchObject({ pickCount: 2, picked: true })
    })
  })

  it('refuses a participant who is not the facilitator when changing the stage', async () => {
    const { bia } = await twoPeopleInARetro()
    expect(await bia.setStage('discussing')).toEqual({ ok: false, error: 'FORBIDDEN' })
  })
})
