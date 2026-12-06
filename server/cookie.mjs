import { createHmac, timingSafeEqual } from 'node:crypto'

export const COOKIE = 'ff_session'
export const SESSION_MAX_AGE = 2_592_000

export function hmacHex(secret, value) {
  return createHmac('sha256', secret).update(value).digest('hex')
}

export function hmacEqual(secret, value, hexHash) {
  if (typeof hexHash !== 'string' || hexHash.length === 0 || hexHash.length % 2 !== 0) return false
  const actual = Buffer.from(hmacHex(secret, value), 'hex')
  const expected = Buffer.from(hexHash, 'hex')
  if (actual.length !== expected.length) return false
  return timingSafeEqual(actual, expected)
}

export function tokenFrom(headers) {
  const raw = headers?.cookie ?? headers?.Cookie ?? ''
  if (typeof raw !== 'string' || raw.length === 0) return ''
  for (const part of raw.split(';')) {
    const piece = part.trim()
    const eq = piece.indexOf('=')
    if (eq === -1) continue
    if (piece.slice(0, eq) === COOKIE) return piece.slice(eq + 1)
  }
  return ''
}

export function sessionCookie(token, { secure, maxAge }) {
  const parts = [`${COOKIE}=${token}`, 'HttpOnly', 'SameSite=Lax', 'Path=/', `Max-Age=${maxAge}`]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export function isHttps(req) {
  const proto = req.headers?.['x-forwarded-proto']
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') return true
  return Boolean(req.socket?.encrypted)
}
