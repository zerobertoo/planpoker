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

  async createRetro(name: string) {
    const result = await this.socket.emitWithAck('room:create', { name, kind: 'retro' })
    if (result.ok) this.session = result.data
    return result
  }

  async joinRoom(roomId: string, name: string) {
    const result = await this.socket.emitWithAck('room:join', { roomId, name })
    if (result.ok) this.session = result.data
    return result
  }

  addCard(column: 'good' | 'improve', text: string, anonymous: boolean): Promise<Ack> {
    return this.socket.emitWithAck('retro:card:add', { column, text, anonymous })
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

    expect((await bia.addCard('good', 'Great teamwork', false)).ok).toBe(true)

    await vi.waitFor(() => {
      expect(ana.latest.cards.map(({ text }) => text)).toEqual(['Great teamwork'])
    })
    expect(ana.latest.cards[0]).toMatchObject({ authorName: 'Bia', mine: false, column: 'good' })
  })

  it('never sends the author of an anonymous card to anyone else', async () => {
    const { ana, bia } = await twoPeopleInARetro()

    expect((await bia.addCard('improve', 'Too many meetings', true)).ok).toBe(true)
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
    await bia.addCard('improve', 'Too many meetings', true)

    await vi.waitFor(() => expect(bia.latest.cards[0]?.mine).toBe(true))
    expect(bia.latest.cards[0]?.authorName).toBeNull()
  })

  it('counts who wants to talk about a card, in the discussion stage only', async () => {
    const { ana, bia } = await twoPeopleInARetro()
    await bia.addCard('good', 'Fast reviews', false)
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
