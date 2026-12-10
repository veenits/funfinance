import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  me: vi.fn(),
  pullTransactions: vi.fn(),
  pushTransactions: vi.fn(),
  requestCode: vi.fn(),
  verifyCode: vi.fn(),
  logout: vi.fn(),
}))

vi.mock('../../src/lib/api', () => api)

import Dexie from 'dexie'
import { checkSession, getAccountState } from '../../src/lib/account'

describe('checkSession', () => {
  afterEach(async () => {
    api.me.mockReset()
    api.pullTransactions.mockReset()
    await Dexie.delete('pocketpal')
  })

  it('keeps the signed-in session when /api/me returns 503', async () => {
    api.me.mockResolvedValue({ id: 'user-1', email: 'user@example.com' })
    api.pullTransactions.mockResolvedValue([])
    await checkSession()
    expect(getAccountState().status).toBe('signedIn')

    api.me.mockRejectedValue(Object.assign(new Error('API 503'), { status: 503 }))
    await checkSession()

    expect(getAccountState()).toMatchObject({
      status: 'signedIn',
      accountId: 'user-1',
      email: 'user@example.com',
    })
  })
})
