import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { addRosterName, createRotation } from '@sprintkit/room-rules'
import { afterEach, describe, expect, it } from 'vitest'
import { SqliteTeamStore } from './sqlite-team-store.ts'

const directories: string[] = []
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true })
})

function databaseFile() {
  const directory = mkdtempSync(join(tmpdir(), 'sprintkit-'))
  directories.push(directory)
  return join(directory, 'test.db')
}

describe('SqliteTeamStore', () => {
  it('finds a team by either hash and keeps the rotation across reopen', () => {
    const file = databaseFile()
    const first = new SqliteTeamStore(file)
    const added = addRosterName(createRotation(), 'Ana')
    if (!added.ok) throw new Error('setup')
    first.create({ id: 't1', rotation: createRotation(), createdAt: 1 }, 'inv', 'adm')
    first.saveRotation('t1', added.rotation)
    first.close()

    const second = new SqliteTeamStore(file)
    expect(second.findByInviteHash('inv')?.rotation.roster).toEqual(['Ana'])
    expect(second.findByAdminHash('adm')?.id).toBe('t1')
    expect(second.findByAdminHash('inv')).toBeUndefined()
    second.close()
  })

  it('stops honoring an invite hash once it is replaced', () => {
    const store = new SqliteTeamStore(databaseFile())
    store.create({ id: 't1', rotation: createRotation(), createdAt: 1 }, 'old', 'adm')
    store.replaceInviteHash('t1', 'new')
    expect(store.findByInviteHash('old')).toBeUndefined()
    expect(store.findByInviteHash('new')?.id).toBe('t1')
    store.close()
  })
})
