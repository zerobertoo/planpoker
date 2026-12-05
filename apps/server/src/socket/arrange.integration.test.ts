import type {
  ClientToServerEvents,
  RetroRoomView,
  RoomView,
  ServerToClientEvents,
  Session,
} from '@sprintkit/shared'
import { io as connect, type Socket } from 'socket.io-client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildApp } from '../app.ts'

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>

class Client {
  readonly states: RoomView[] = []
  readonly rawStates: string[] = []
  session: Session | null = null
  readonly socket: ClientSocket

  private constructor(socket: ClientSocket) {
    this.socket = socket
    socket.on('room:state', (view) => {
      this.states.push(view)
      this.rawStates.push(JSON.stringify(view))
    })
  }

  static async connect(url: string): Promise<Client> {
    const socket: ClientSocket = connect(url, { transports: ['websocket'], forceNew: true })
    const client = new Client(socket)
    await new Promise<void>((resolve) => socket.once('connect', () => resolve()))
    return client
  }

  get retro(): RetroRoomView | null {
    const view = this.states.at(-1)
    return view?.kind === 'retro' ? view : null
  }
}

const openClients: Client[] = []
const openApps: Array<ReturnType<typeof buildApp>> = []

async function retroWithTwoPeople() {
  const server = buildApp({ maintenanceIntervalMs: 0 })
  openApps.push(server)
  await server.app.listen({ port: 0, host: '127.0.0.1' })
  const address = server.app.server.address()
  if (!address || typeof address === 'string') throw new Error('Server has no TCP address')
  const url = `http://127.0.0.1:${address.port}`
  const ana = await Client.connect(url)
  const bia = await Client.connect(url)
  openClients.push(ana, bia)
  const created = await ana.socket.emitWithAck('room:create', { name: 'Ana', kind: 'retro' })
  if (created.ok) ana.session = created.data
  const joined = await bia.socket.emitWithAck('room:join', {
    roomId: ana.session?.roomId ?? '',
    name: 'Bia',
  })
  if (joined.ok) bia.session = joined.data
  return { ana, bia }
}

async function biaWritesACard(bia: Client): Promise<string> {
  const column = bia.retro?.columns[0]?.id ?? ''
  await bia.socket.emitWithAck('retro:card:add', {
    column,
    text: 'a secret opinion',
    anonymous: true,
  })
  await vi.waitFor(() => expect(bia.retro?.cards.length).toBe(1))
  return bia.retro?.cards[0]?.id ?? ''
}

afterEach(async () => {
  for (const client of openClients.splice(0)) client.socket.disconnect()
  for (const server of openApps.splice(0)) await server.app.close()
})

describe('arranging the retro board', () => {
  it('gives a new card a place inside its lane', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    await biaWritesACard(bia)
    await vi.waitFor(() => expect(ana.retro?.cards.length).toBe(1))
    const card = ana.retro?.cards[0]
    expect(card?.x).toBeGreaterThanOrEqual(0)
    expect(card?.y).toBeGreaterThanOrEqual(0)
  })

  it('shows everyone where the facilitator dropped a card', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const cardId = await biaWritesACard(bia)
    const result = await ana.socket.emitWithAck('retro:card:move', { cardId, x: 1.2, y: 2.5 })
    expect(result.ok).toBe(true)
    await vi.waitFor(() => {
      expect(bia.retro?.cards[0]).toMatchObject({ x: 1.2, y: 2.5 })
      expect(ana.retro?.cards[0]).toMatchObject({ x: 1.2, y: 2.5 })
    })
  })

  it('lets a participant arrange by default, and refuses them once the facilitator restricts it', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const cardId = await biaWritesACard(bia)
    expect(bia.retro?.arrangeMode).toBe('everyone')
    expect((await bia.socket.emitWithAck('retro:card:move', { cardId, x: 1, y: 1 })).ok).toBe(true)

    expect((await bia.socket.emitWithAck('retro:arrange:set', { mode: 'facilitator' })).ok).toBe(
      false,
    )
    expect((await ana.socket.emitWithAck('retro:arrange:set', { mode: 'facilitator' })).ok).toBe(
      true,
    )
    await vi.waitFor(() => expect(bia.retro?.arrangeMode).toBe('facilitator'))
    expect(await bia.socket.emitWithAck('retro:card:move', { cardId, x: 1, y: 1 })).toEqual({
      ok: false,
      error: 'FORBIDDEN',
    })
  })

  it('rejects malformed payloads', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const cardId = await biaWritesACard(bia)
    for (const payload of [
      { cardId, x: 'left', y: 1 },
      { cardId, x: 1 },
      { cardId, x: 1, y: 1, groupId: 'x' },
      { cardId: '', x: 1, y: 1 },
    ]) {
      expect(await ana.socket.emitWithAck('retro:card:move', payload as never)).toEqual({
        ok: false,
        error: 'INVALID_PAYLOAD',
      })
    }
    expect(await ana.socket.emitWithAck('retro:arrange:set', { mode: 'nobody' } as never)).toEqual({
      ok: false,
      error: 'INVALID_PAYLOAD',
    })
  })

  it('never reveals the author of an anonymous card, however the board is arranged', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const cardId = await biaWritesACard(bia)
    await ana.socket.emitWithAck('retro:card:move', { cardId, x: 1, y: 1 })
    await ana.socket.emitWithAck('retro:arrange:set', { mode: 'everyone' })
    await bia.socket.emitWithAck('retro:card:move', { cardId, x: 0.4, y: 0.4 })
    await vi.waitFor(() => expect(ana.retro?.cards[0]).toMatchObject({ x: 0.4, y: 0.4 }))

    const biaId = bia.session?.participantId ?? ''
    for (const raw of ana.rawStates) {
      const card = (JSON.parse(raw) as RetroRoomView).cards[0]
      if (card) {
        expect(card.authorName).toBeNull()
        expect(JSON.stringify(card)).not.toContain(biaId)
        expect(JSON.stringify(card)).not.toContain('Bia')
      }
    }
  })
})
