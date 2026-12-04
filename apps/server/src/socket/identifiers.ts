import { randomBytes, randomUUID } from 'node:crypto'

export const newRoomId = () => randomBytes(16).toString('base64url')
export const newParticipantId = () => randomUUID()
export const newToken = () => randomBytes(32).toString('base64url')
