import { describe, expect, it, vi } from 'vitest'
// @ts-expect-error The server module is JavaScript and has no declaration file.
import { sendLoginCode } from '../server/mail.mjs'

describe('Resend login-code request', () => {
  it('sends the request shape accepted by Resend', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true })

    await sendLoginCode({ apiKey: 're_test_key', from: 'login@yieldtracker.info', to: 'user@example.com', code: '123456', fetchImpl })

    expect(fetchImpl).toHaveBeenCalledOnce()
    const [url, options] = fetchImpl.mock.calls[0]
    expect(url).toBe('https://api.resend.com/emails')
    expect(options.method).toBe('POST')
    expect(options.headers).toMatchObject({
      authorization: 'Bearer re_test_key',
      'content-type': 'application/json',
    })
    expect(JSON.parse(options.body)).toEqual({
      from: 'login@yieldtracker.info',
      to: ['user@example.com'],
      subject: 'Your Fun Finance code',
      html: 'Your Fun Finance sign-in code is <strong>123456</strong>. It expires in 10 minutes.',
      text: 'Your Fun Finance sign-in code is 123456. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email.\n',
    })
    expect(options.signal).toBeDefined()
  })

  it('classifies a Resend 422 as a rejected recipient', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 422 })

    await expect(sendLoginCode({ apiKey: 're_test_key', from: 'login@yieldtracker.info', to: 'user@example.com', code: '123456', fetchImpl }))
      .rejects.toMatchObject({ code: 'recipient_rejected' })
  })
})
