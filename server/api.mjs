import { hmacEqual, hmacHex, sessionCookie, SESSION_MAX_AGE, tokenFrom } from './cookie.mjs'
import { TEST_EMAIL, testLoginEnabled } from './testLogin.mjs'
import { normalizeCode, normalizeEmail, validateBatch } from './validate.mjs'

const HOUR_MS = 60 * 60 * 1000
const CODE_MS = 10 * 60 * 1000
const SESSION_MS = SESSION_MAX_AGE * 1000
const SEND_LIMIT = 5

function addMillis(iso, ms) {
  return new Date(Date.parse(iso) + ms).toISOString()
}

function json(status, value) {
  return {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
    body: JSON.stringify(value),
  }
}

function err(status, code) {
  return json(status, { error: code })
}

function empty(status, headers = {}) {
  return { status, headers: { 'cache-control': 'no-store', ...headers }, body: '' }
}

function withSession(result, token, https) {
  return {
    status: result.status,
    body: result.body,
    headers: {
      ...result.headers,
      'set-cookie': sessionCookie(token, { secure: Boolean(https), maxAge: SESSION_MAX_AGE }),
    },
  }
}

function isJson(headers) {
  const value = headers?.['content-type'] ?? headers?.['Content-Type'] ?? ''
  return String(value).toLowerCase().includes('application/json')
}

function readJson(request) {
  if (!isJson(request.headers)) return { error: err(415, 'unsupported_media_type') }
  if (!request.bodyText) return { error: err(400, 'invalid_json') }
  try {
    return { value: JSON.parse(request.bodyText) }
  } catch {
    return { error: err(400, 'invalid_json') }
  }
}

export function createApi(deps) {
  const { db, env, now, sendMail, newCode, newToken } = deps

  async function ready() {
    if (!env.DATABASE_URL || !db) return err(503, 'database_not_configured')
    if (!env.AUTH_SECRET) return err(503, 'auth_not_configured')
    try {
      await db.migrate()
      return null
    } catch {
      console.error('database migrate failed')
      return err(503, 'database_unavailable')
    }
  }

  async function sessionOf(request) {
    const token = tokenFrom(request.headers)
    if (!token) return null
    const stamp = now()
    const session = await db.readSession(hmacHex(env.AUTH_SECRET, token), stamp)
    if (!session) return null
    const slid = await db.slideSession(session.sessionId, addMillis(stamp, SESSION_MS), stamp)
    if (!slid) return null
    return { ...session, token }
  }

  async function requestCode(request) {
    const parsed = readJson(request)
    if (parsed.error) return parsed.error
    const email = normalizeEmail(parsed.value?.email)
    if (!email) return err(400, 'invalid_email')
    const blocked = await ready()
    if (blocked) return blocked
    if (!env.RESEND_API_KEY || !env.MAIL_FROM) return err(503, 'email_not_configured')

    const stamp = now()
    let recent
    try {
      recent = await db.countRecentCodes(email, addMillis(stamp, -HOUR_MS))
    } catch {
      console.error('database read failed')
      return err(503, 'database_unavailable')
    }
    if (recent >= SEND_LIMIT) return err(429, 'rate_limited')

    const code = newCode()
    let stored
    try {
      stored = await db.replaceActiveCode({
        email,
        codeHash: hmacHex(env.AUTH_SECRET, code),
        expiresAt: addMillis(stamp, CODE_MS),
        now: stamp,
      })
      await sendMail({ to: email, code })
    } catch (error) {
      if (stored?.id) {
        try { await db.invalidateCode(stored.id, stamp) } catch { /* the send result still stands */ }
      }
      if (error?.code === 'recipient_rejected') return err(400, 'recipient_rejected')
      if (error?.code === 'send_failed') return err(502, 'send_failed')
      console.error('auth request failed')
      return err(503, 'database_unavailable')
    }
    return json(200, { ok: true })
  }

  async function verify(request) {
    const parsed = readJson(request)
    if (parsed.error) return parsed.error
    const email = normalizeEmail(parsed.value?.email)
    if (!email) return err(400, 'invalid_email')
    const code = normalizeCode(parsed.value?.code)
    if (!code) return err(400, 'invalid_code')
    const blocked = await ready()
    if (blocked) return blocked

    const stamp = now()
    let active
    try {
      active = await db.findActiveCode(email, stamp)
    } catch {
      console.error('database read failed')
      return err(503, 'database_unavailable')
    }
    if (!active || !hmacEqual(env.AUTH_SECRET, code, active.codeHash)) {
      if (active) {
        try { await db.recordFailure(active.id, stamp) } catch {
          console.error('database write failed')
          return err(503, 'database_unavailable')
        }
      }
      return err(401, 'invalid_code')
    }

    const token = newToken()
    let user
    try {
      user = await db.consumeCodeAndOpenSession({
        codeId: active.id,
        email,
        tokenHash: hmacHex(env.AUTH_SECRET, token),
        expiresAt: addMillis(stamp, SESSION_MS),
        now: stamp,
      })
    } catch {
      console.error('database write failed')
      return err(503, 'database_unavailable')
    }
    if (!user) return err(401, 'invalid_code')
    return withSession(json(200, { email: user.email }), token, request.https)
  }

  async function testSignIn(request) {
    const parsed = readJson(request)
    if (parsed.error) return parsed.error
    if (parsed.value?.username !== 'test' || parsed.value?.password !== 'test') return err(401, 'invalid_credentials')
    const blocked = await ready()
    if (blocked) return blocked
    const stamp = now()
    const token = newToken()
    // Reuses the email-code tables: make a code and spend it straight away, so no database changes.
    const code = await db.replaceActiveCode({
      email: TEST_EMAIL,
      codeHash: hmacHex(env.AUTH_SECRET, token),
      expiresAt: addMillis(stamp, CODE_MS),
      now: stamp,
    })
    const user = await db.consumeCodeAndOpenSession({
      codeId: code.id,
      email: TEST_EMAIL,
      tokenHash: hmacHex(env.AUTH_SECRET, token),
      expiresAt: addMillis(stamp, SESSION_MS),
      now: stamp,
    })
    if (!user) return err(503, 'database_unavailable')
    return withSession(json(200, { email: user.email }), token, request.https)
  }

  async function logout(request) {
    const token = tokenFrom(request.headers)
    if (token && env.AUTH_SECRET && env.DATABASE_URL && db) {
      try {
        await db.migrate()
        await db.deleteSessionByHash(hmacHex(env.AUTH_SECRET, token))
      } catch {
        console.error('logout failed')
      }
    }
    return empty(204, { 'set-cookie': sessionCookie('', { secure: Boolean(request.https), maxAge: 0 }) })
  }

  async function me(request) {
    const blocked = await ready()
    if (blocked) return blocked
    let session
    try {
      session = await sessionOf(request)
    } catch {
      console.error('database read failed')
      return err(503, 'database_unavailable')
    }
    if (!session) return err(401, 'unauthorized')
    return withSession(json(200, { id: session.userId, email: session.email }), session.token, request.https)
  }

  async function getTransactions(request) {
    const blocked = await ready()
    if (blocked) return blocked
    let session
    try {
      session = await sessionOf(request)
    } catch {
      console.error('database read failed')
      return err(503, 'database_unavailable')
    }
    if (!session) return err(401, 'unauthorized')
    try {
      const transactions = await db.listTransactions(session.userId)
      return withSession(json(200, { transactions }), session.token, request.https)
    } catch {
      console.error('database read failed')
      return err(503, 'database_unavailable')
    }
  }

  async function postTransactions(request) {
    const blocked = await ready()
    if (blocked) return blocked
    let session
    try {
      session = await sessionOf(request)
    } catch {
      console.error('database read failed')
      return err(503, 'database_unavailable')
    }
    if (!session) return err(401, 'unauthorized')
    const parsed = readJson(request)
    if (parsed.error) return withSession(parsed.error, session.token, request.https)
    const batch = validateBatch(parsed.value)
    if (batch.error) return withSession(err(400, batch.error), session.token, request.https)
    try {
      const result = await db.applyTransactions(session.userId, batch.rows)
      return withSession(json(200, { accepted: result.accepted }), session.token, request.https)
    } catch {
      console.error('database write failed')
      return err(503, 'database_unavailable')
    }
  }

  return async function dispatch(request) {
    const method = request.method || 'GET'
    const path = request.path
    if (method === 'OPTIONS') return empty(204)
    try {
      if (path === '/api/auth/request') {
        return method === 'POST' ? await requestCode(request) : err(405, 'method_not_allowed')
      }
      if (path === '/api/auth/verify') {
        return method === 'POST' ? await verify(request) : err(405, 'method_not_allowed')
      }
      if (path === '/api/auth/test' && testLoginEnabled(env)) {
        return method === 'POST' ? await testSignIn(request) : err(405, 'method_not_allowed')
      }
      if (path === '/api/auth/logout') {
        return method === 'POST' ? await logout(request) : err(405, 'method_not_allowed')
      }
      if (path === '/api/me') {
        return method === 'GET' ? await me(request) : err(405, 'method_not_allowed')
      }
      if (path === '/api/transactions') {
        if (method === 'GET') return await getTransactions(request)
        if (method === 'POST') return await postTransactions(request)
        return err(405, 'method_not_allowed')
      }
      return err(404, 'not_found')
    } catch {
      console.error('api failed')
      return err(500, 'server_error')
    }
  }
}
