import {
  CANVAS_CARD_HEIGHT,
  CANVAS_CARD_WIDTH,
  type ClientToServerEvents,
  MAX_CANVAS_CARD_SIZE,
  type RetroRoomView,
  type RoomView,
  type ServerToClientEvents,
  type Session,
} from '@sprintkit/shared'
import { io as connect, type Socket } from 'socket.io-client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildApp } from '../app.ts'

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>

class Client {
  readonly states: RoomView[] = []
  session: Session | null = null
  readonly socket: ClientSocket

  private constructor(socket: ClientSocket) {
    this.socket = socket
    socket.on('room:state', (view) => this.states.push(view))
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
  await bia.socket.emitWithAck('retro:card:add', { column, text: 'a note', anonymous: true })
  await vi.waitFor(() => expect(bia.retro?.cards.length).toBe(1))
  return bia.retro?.cards[0]?.id ?? ''
}

afterEach(async () => {
  for (const client of openClients.splice(0)) client.socket.disconnect()
  for (const server of openApps.splice(0)) await server.app.close()
})

describe('resizing a card on the retro board', () => {
  it('starts every card at the default size', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    await biaWritesACard(bia)
    await vi.waitFor(() => expect(ana.retro?.cards.length).toBe(1))
    expect(ana.retro?.cards[0]).toMatchObject({
      width: CANVAS_CARD_WIDTH,
      height: CANVAS_CARD_HEIGHT,
    })
  })

  it('shows everyone the size the facilitator chose', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const cardId = await biaWritesACard(bia)
    const result = await ana.socket.emitWithAck('retro:card:resize', {
      cardId,
      width: 0.5,
      height: 0.4,
    })
    expect(result.ok).toBe(true)
    await vi.waitFor(() => {
      expect(bia.retro?.cards[0]).toMatchObject({ width: 0.5, height: 0.4 })
      expect(ana.retro?.cards[0]).toMatchObject({ width: 0.5, height: 0.4 })
    })
  })

  it('clamps a size that is too big', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const cardId = await biaWritesACard(bia)
    await ana.socket.emitWithAck('retro:card:resize', { cardId, width: 50, height: 50 })
    await vi.waitFor(() =>
      expect(ana.retro?.cards[0]).toMatchObject({
        width: MAX_CANVAS_CARD_SIZE,
        height: MAX_CANVAS_CARD_SIZE,
      }),
    )
  })

  it('lets a participant resize by default, and refuses them once the facilitator restricts it', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const cardId = await biaWritesACard(bia)
    expect(
      (await bia.socket.emitWithAck('retro:card:resize', { cardId, width: 0.4, height: 0.4 })).ok,
    ).toBe(true)
    await ana.socket.emitWithAck('retro:arrange:set', { mode: 'facilitator' })
    await vi.waitFor(() => expect(bia.retro?.arrangeMode).toBe('facilitator'))
    expect(
      await bia.socket.emitWithAck('retro:card:resize', { cardId, width: 0.3, height: 0.3 }),
    ).toEqual({ ok: false, error: 'FORBIDDEN' })
  })

  it('rejects malformed payloads', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const cardId = await biaWritesACard(bia)
    for (const payload of [
      { cardId, width: 'wide', height: 0.3 },
      { cardId, width: 0.3 },
      { cardId, width: 0.3, height: 0.3, x: 1 },
      { cardId: '', width: 0.3, height: 0.3 },
    ]) {
      expect(await ana.socket.emitWithAck('retro:card:resize', payload as never)).toEqual({
        ok: false,
        error: 'INVALID_PAYLOAD',
      })
    }
  })
})
