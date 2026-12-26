import { afterEach, describe, expect, it, vi } from 'vitest'
// @ts-expect-error The server module is JavaScript and has no declaration file.
import { createApi } from '../server/api.mjs'

const request = (body: unknown) => ({
  method: 'POST',
  path: '/api/auth/request',
  headers: { 'content-type': 'application/json' },
  bodyText: JSON.stringify(body),
  https: false,
})

const baseDeps = () => ({
  env: { DATABASE_URL: 'postgres://test', AUTH_SECRET: 'secret', RESEND_API_KEY: 'resend', MAIL_FROM: 'Fun Finance <noreply@example.com>' },
  db: {
    migrate: vi.fn().mockResolvedValue(undefined),
    countRecentCodes: vi.fn(),
    replaceActiveCode: vi.fn().mockResolvedValue({ id: 'code-1' }),
  },
  now: () => '2026-12-09T17:00:00.000Z',
  sendMail: vi.fn().mockResolvedValue(undefined),
  newCode: () => '123456',
  newToken: () => 'token',
})

afterEach(() => vi.restoreAllMocks())

describe('auth request API', () => {
  it('returns 429 when the address has reached the send limit', async () => {
    const deps = baseDeps()
    deps.db.countRecentCodes.mockResolvedValue(5)
    const dispatch = createApi(deps)

    await expect(dispatch(request({ email: 'user@example.com' }))).resolves.toMatchObject({ status: 429 })
    expect(deps.sendMail).not.toHaveBeenCalled()
  })

  it('does not print the plaintext code', async () => {
    const deps = baseDeps()
    deps.db.countRecentCodes.mockResolvedValue(0)
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const dispatch = createApi(deps)

    await expect(dispatch(request({ email: 'user@example.com' }))).resolves.toMatchObject({ status: 200 })
    expect(error.mock.calls.flat().join(' ')).not.toContain('123456')
  })

  it('returns a clear client error when Resend rejects the recipient', async () => {
    const deps = baseDeps()
    deps.db.countRecentCodes.mockResolvedValue(0)
    deps.sendMail.mockRejectedValue(Object.assign(new Error('recipient_rejected'), { code: 'recipient_rejected' }))
    const dispatch = createApi(deps)

    await expect(dispatch(request({ email: 'user@example.com' }))).resolves.toMatchObject({
      status: 400,
      body: JSON.stringify({ error: 'recipient_rejected' }),
    })
  })
})
