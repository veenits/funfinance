import { describe, expect, it } from 'vitest'
// @ts-expect-error The server module is JavaScript and has no declaration file.
import { createApi } from '../server/api.mjs'
// @ts-expect-error The server module is JavaScript and has no declaration file.
import { createMemoryDb } from '../server/memoryDb.mjs'

const api = (extra: Record<string, string>) => createApi({
  db: createMemoryDb(),
  env: { DATABASE_URL: 'memory', AUTH_SECRET: 'secret', ...extra },
  now: () => '2026-12-09T17:00:00.000Z',
  newToken: () => 'token',
})

const login = (username: string, password: string) => ({
  method: 'POST',
  path: '/api/auth/test',
  headers: { 'content-type': 'application/json' },
  bodyText: JSON.stringify({ username, password }),
  https: false,
})

describe('test account sign-in', () => {
  it('signs in test/test when turned on', async () => {
    const dispatch = api({ TEST_LOGIN: '1' })
    const res = await dispatch(login('test', 'test'))
    expect(res.status).toBe(200)
    const me = await dispatch({ method: 'GET', path: '/api/me', headers: { cookie: res.headers['set-cookie'].split(';')[0] } })
    expect(JSON.parse(me.body).email).toBe('test@test.local')
  })

  it('rejects any other password', async () => {
    const res = await api({ TEST_LOGIN: '1' })(login('test', 'nope'))
    expect(res.status).toBe(401)
    expect(res.headers['set-cookie']).toBeUndefined()
  })

  it.each([
    ['not turned on', {}],
    ['in production', { TEST_LOGIN: '1', NODE_ENV: 'production' }],
    ['on Render', { TEST_LOGIN: '1', RENDER: 'true' }],
  ])('does not exist when %s', async (_name, env) => {
    const res = await api(env as Record<string, string>)(login('test', 'test'))
    expect(res.status).toBe(404)
    expect(res.headers['set-cookie']).toBeUndefined()
  })
})
