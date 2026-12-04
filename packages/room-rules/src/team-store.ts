import type { SongRotation } from './song-rotation.ts'

export interface TeamRecord {
  id: string
  rotation: SongRotation
  createdAt: number
}

export interface TeamStore {
  create(record: TeamRecord, inviteHash: string, adminHash: string): void
  findByInviteHash(inviteHash: string): TeamRecord | undefined
  findByAdminHash(adminHash: string): TeamRecord | undefined
  saveRotation(teamId: string, rotation: SongRotation): void
  replaceInviteHash(teamId: string, inviteHash: string): void
  close(): void
}

export class InMemoryTeamStore implements TeamStore {
  private readonly teams = new Map<string, TeamRecord>()
  private readonly inviteHashes = new Map<string, string>()
  private readonly adminHashes = new Map<string, string>()

  create(record: TeamRecord, inviteHash: string, adminHash: string): void {
    this.teams.set(record.id, record)
    this.inviteHashes.set(inviteHash, record.id)
    this.adminHashes.set(adminHash, record.id)
  }

  findByInviteHash(inviteHash: string): TeamRecord | undefined {
    return this.find(this.inviteHashes.get(inviteHash))
  }

  findByAdminHash(adminHash: string): TeamRecord | undefined {
    return this.find(this.adminHashes.get(adminHash))
  }

  saveRotation(teamId: string, rotation: SongRotation): void {
    const team = this.teams.get(teamId)
    if (team) this.teams.set(teamId, { ...team, rotation })
  }

  replaceInviteHash(teamId: string, inviteHash: string): void {
    for (const [hash, id] of this.inviteHashes) {
      if (id === teamId) this.inviteHashes.delete(hash)
    }
    this.inviteHashes.set(inviteHash, teamId)
  }

  close(): void {}

  private find(teamId: string | undefined): TeamRecord | undefined {
    return teamId === undefined ? undefined : this.teams.get(teamId)
  }
}
