import { createHash, randomBytes, randomUUID } from 'node:crypto'

export const newRoomId = () => randomBytes(16).toString('base64url')
export const newParticipantId = () => randomUUID()
export const newToken = () => randomBytes(32).toString('base64url')
// 192 bits: unguessable, so the link itself is the credential and only its hash is stored.
export const newTeamSecret = () => randomBytes(24).toString('base64url')
export const hashTeamSecret = (secret: string) => createHash('sha256').update(secret).digest('hex')
