import { describe, expect, it } from 'vitest'
import { ApiError } from '../../src/lib/api'
import { authErrorMessage } from '../../src/lib/auth-errors'

describe('auth error messages', () => {
  const messages = {
    invalid: 'invalid',
    unavailable: 'service unavailable',
    network: 'network error',
  }

  it('explains that account sign-in is unavailable for a 503', () => {
    expect(authErrorMessage(new ApiError(503), messages.invalid, messages.unavailable, messages.network)).toBe(messages.unavailable)
  })

  it('keeps invalid email and other failures distinct', () => {
    expect(authErrorMessage(new ApiError(400), messages.invalid, messages.unavailable, messages.network)).toBe(messages.invalid)
    expect(authErrorMessage(new Error('offline'), messages.invalid, messages.unavailable, messages.network)).toBe(messages.network)
  })
})
