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

async function biaWritesTwoCards(bia: Client): Promise<[string, string]> {
  const column = bia.retro?.columns[0]?.id ?? ''
  for (const text of ['a secret opinion', 'another secret']) {
    await bia.socket.emitWithAck('retro:card:add', { column, text, anonymous: true })
  }
  await vi.waitFor(() => expect(bia.retro?.cards.length).toBe(2))
  const [first, second] = bia.retro?.cards ?? []
  return [first?.id ?? '', second?.id ?? '']
}

afterEach(async () => {
  for (const client of openClients.splice(0)) client.socket.disconnect()
  for (const server of openApps.splice(0)) await server.app.close()
})

describe('grouping cards on the retro canvas', () => {
  it('groups two cards for everyone, with a server generated id', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const [first, second] = await biaWritesTwoCards(bia)
    const result = await ana.socket.emitWithAck('retro:card:group', {
      cardId: first,
      target: { kind: 'card', cardId: second },
    })
    expect(result.ok).toBe(true)
    await vi.waitFor(() => {
      expect(bia.retro?.groups).toHaveLength(1)
      expect(ana.retro?.cards.every((card) => card.groupId === ana.retro?.groups[0]?.id)).toBe(true)
    })
  })

  it('renames, moves and dissolves a group', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const [first, second] = await biaWritesTwoCards(bia)
    await ana.socket.emitWithAck('retro:card:group', {
      cardId: first,
      target: { kind: 'card', cardId: second },
    })
    await vi.waitFor(() => expect(ana.retro?.groups).toHaveLength(1))
    const groupId = ana.retro?.groups[0]?.id ?? ''

    expect(
      (await ana.socket.emitWithAck('retro:group:rename', { groupId, title: 'Deploys' })).ok,
    ).toBe(true)
    expect((await ana.socket.emitWithAck('retro:group:move', { groupId, x: 0.1, y: 2 })).ok).toBe(
      true,
    )
    await vi.waitFor(() =>
      expect(bia.retro?.groups[0]).toMatchObject({ title: 'Deploys', x: 0.1, y: 2 }),
    )

    expect((await ana.socket.emitWithAck('retro:group:dissolve', { groupId })).ok).toBe(true)
    await vi.waitFor(() => {
      expect(bia.retro?.groups).toEqual([])
      expect(bia.retro?.cards.every((card) => card.groupId === null)).toBe(true)
    })
  })

  it('lets a participant group by default, and refuses them once the facilitator restricts it', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const [first, second] = await biaWritesTwoCards(bia)
    await ana.socket.emitWithAck('retro:arrange:set', { mode: 'facilitator' })
    await vi.waitFor(() => expect(bia.retro?.arrangeMode).toBe('facilitator'))
    expect(
      await bia.socket.emitWithAck('retro:card:group', {
        cardId: first,
        target: { kind: 'card', cardId: second },
      }),
    ).toEqual({ ok: false, error: 'FORBIDDEN' })
    await ana.socket.emitWithAck('retro:arrange:set', { mode: 'everyone' })
    await vi.waitFor(() => expect(bia.retro?.arrangeMode).toBe('everyone'))
    expect(
      (
        await bia.socket.emitWithAck('retro:card:group', {
          cardId: first,
          target: { kind: 'card', cardId: second },
        })
      ).ok,
    ).toBe(true)
  })

  it('rejects malformed payloads', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const [first, second] = await biaWritesTwoCards(bia)
    const cases: Array<[keyof ClientToServerEvents, unknown]> = [
      [
        'retro:card:group',
        { cardId: first, target: { kind: 'card', cardId: second, newGroupId: 'forced' } },
      ],
      ['retro:card:group', { cardId: first, target: { kind: 'nowhere' } }],
      ['retro:card:group', { cardId: first, target: { kind: 'none', x: 'a', y: 1 } }],
      ['retro:group:rename', { groupId: 'g', title: 'x'.repeat(200) }],
      ['retro:group:move', { groupId: 'g', x: 1 }],
      ['retro:group:dissolve', {}],
    ]
    for (const [event, payload] of cases) {
      const result = await (ana.socket.emitWithAck as (e: string, p: unknown) => Promise<unknown>)(
        event,
        payload,
      )
      expect(result).toEqual({ ok: false, error: 'INVALID_PAYLOAD' })
    }
  })

  it('never reveals the author of an anonymous card through groups', async () => {
    const { ana, bia } = await retroWithTwoPeople()
    const [first, second] = await biaWritesTwoCards(bia)
    await ana.socket.emitWithAck('retro:arrange:set', { mode: 'everyone' })
    await bia.socket.emitWithAck('retro:card:group', {
      cardId: first,
      target: { kind: 'card', cardId: second },
    })
    await vi.waitFor(() => expect(ana.retro?.groups).toHaveLength(1))
    const groupId = ana.retro?.groups[0]?.id ?? ''
    await bia.socket.emitWithAck('retro:group:rename', { groupId, title: 'Topic' })
    await vi.waitFor(() => expect(ana.retro?.groups[0]?.title).toBe('Topic'))

    const biaId = bia.session?.participantId ?? ''
    for (const raw of ana.rawStates) {
      const view = JSON.parse(raw) as RetroRoomView
      for (const card of view.cards) expect(card.authorName).toBeNull()
      const boardOnly = JSON.stringify({ cards: view.cards, groups: view.groups })
      expect(boardOnly).not.toContain(biaId)
      expect(boardOnly).not.toContain('Bia')
    }
  })
})
