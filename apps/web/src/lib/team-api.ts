export interface TeamView {
  roster: string[]
  chosenThisCycle: string[]
  lastChooser: string | null
}

export type TeamApiResult<Value> = { ok: true; value: Value } | { ok: false; error: string }

async function request<Value>(
  path: string,
  method: 'GET' | 'POST',
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<TeamApiResult<Value>> {
  try {
    const response = await fetch(path, {
      method,
      headers: body === undefined ? headers : { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const payload = (await response.json().catch(() => ({}))) as { error?: string }
    if (!response.ok) return { ok: false, error: payload.error ?? 'UNKNOWN' }
    return { ok: true, value: payload as Value }
  } catch {
    return { ok: false, error: 'NETWORK' }
  }
}

export const createTeam = (accessCode: string) =>
  request<{ inviteSecret: string; adminSecret: string }>(
    '/api/teams',
    'POST',
    undefined,
    accessCode ? { 'x-access-code': accessCode } : {},
  )

export const loadInviteTeam = (secret: string) =>
  request<TeamView>(`/api/teams/invite/${encodeURIComponent(secret)}`, 'GET')

export const loadAdminTeam = (secret: string) =>
  request<TeamView>(`/api/teams/admin/${encodeURIComponent(secret)}`, 'GET')

const adminPath = (secret: string, action: string) =>
  `/api/teams/admin/${encodeURIComponent(secret)}/${action}`

export const addRosterName = (secret: string, name: string) =>
  request<TeamView>(adminPath(secret, 'roster'), 'POST', { name })

export const removeRosterName = (secret: string, name: string) =>
  request<TeamView>(adminPath(secret, 'roster/remove'), 'POST', { name })

export const drawChooser = (secret: string) =>
  request<TeamView & { chooser: string }>(adminPath(secret, 'draw'), 'POST', {})

export const chooseChooser = (secret: string, name: string) =>
  request<TeamView & { chooser: string }>(adminPath(secret, 'choose'), 'POST', { name })

export const rotateInvite = (secret: string) =>
  request<{ inviteSecret: string }>(adminPath(secret, 'rotate-invite'), 'POST', {})
