import type {
  AddRetroCardPayload,
  CastVotePayload,
  CreateRoomPayload,
  DeleteRetroCardPayload,
  EditRetroCardPayload,
  JoinRoomPayload,
  LockRoomPayload,
  PickRetroCardPayload,
  RemoveParticipantPayload,
  SetRetroSongPayload,
  SetRetroStagePayload,
  StartTimerPayload,
  TransferFacilitatorPayload,
} from './schemas.ts'
import type { RoomView } from './views.ts'

export const ERROR_CODES = [
  'ROOM_NOT_FOUND',
  'ROOM_FULL',
  'FORBIDDEN',
  'INVALID_PAYLOAD',
  'INVALID_PHASE',
  'RATE_LIMITED',
  'UNAUTHORIZED',
  'ROOM_LOCKED',
  'BANNED',
  'WRONG_MODE',
] as const

export type ErrorCode = (typeof ERROR_CODES)[number]

export type Ack<Data = undefined> =
  | (Data extends undefined ? { ok: true; data?: undefined } : { ok: true; data: Data })
  | { ok: false; error: ErrorCode }

export interface Session {
  roomId: string
  participantId: string
  token: string
}

export interface ClientToServerEvents {
  'room:create': (payload: CreateRoomPayload, ack: (result: Ack<Session>) => void) => void
  'room:join': (payload: JoinRoomPayload, ack: (result: Ack<Session>) => void) => void
  'vote:cast': (payload: CastVotePayload, ack: (result: Ack) => void) => void
  'round:reveal': (ack: (result: Ack) => void) => void
  'round:reset': (ack: (result: Ack) => void) => void
  'timer:start': (payload: StartTimerPayload, ack: (result: Ack) => void) => void
  'timer:stop': (ack: (result: Ack) => void) => void
  'facilitator:transfer': (payload: TransferFacilitatorPayload, ack: (result: Ack) => void) => void
  'participant:remove': (payload: RemoveParticipantPayload, ack: (result: Ack) => void) => void
  'room:lock': (payload: LockRoomPayload, ack: (result: Ack) => void) => void
  'retro:card:add': (payload: AddRetroCardPayload, ack: (result: Ack) => void) => void
  'retro:card:edit': (payload: EditRetroCardPayload, ack: (result: Ack) => void) => void
  'retro:card:delete': (payload: DeleteRetroCardPayload, ack: (result: Ack) => void) => void
  'retro:stage:set': (payload: SetRetroStagePayload, ack: (result: Ack) => void) => void
  'retro:pick': (payload: PickRetroCardPayload, ack: (result: Ack) => void) => void
  'retro:song:set': (payload: SetRetroSongPayload, ack: (result: Ack) => void) => void
}

export interface ServerToClientEvents {
  'room:state': (view: RoomView) => void
  // Sent to a participant the facilitator removed; the server then closes that connection.
  'room:removed': () => void
}
