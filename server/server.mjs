// Serves dist/ and the item 19 API on the existing funfinance web process.
import { createServer } from 'node:http'
import { randomBytes, randomInt } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApi } from './api.mjs'
import { isHttps } from './cookie.mjs'
import { sendLoginCode } from './mail.mjs'
import { createMemoryDb } from './memoryDb.mjs'
import { createPgDb } from './pgDb.mjs'
import { testLoginEnabled } from './testLogin.mjs'

const root = resolve(fileURLToPath(new URL('../dist', import.meta.url)))
const port = Number(process.env.PORT) || 10000
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.map': 'application/json' }
const BODY_LIMIT = 1_000_000

// architect-stack.md §6: sent on every response, including errors and /health.
const security = {
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
}

const env = {
  DATABASE_URL: process.env.DATABASE_URL || '',
  AUTH_SECRET: process.env.AUTH_SECRET || '',
  RESEND_API_KEY: process.env.RESEND_API_KEY || '',
  MAIL_FROM: process.env.MAIL_FROM || '',
  TEST_LOGIN: process.env.TEST_LOGIN || '',
  NODE_ENV: process.env.NODE_ENV || '',
  RENDER: process.env.RENDER || '',
}

// A test run never touches a real database: it keeps everything in memory and only answers this machine.
const testLogin = testLoginEnabled(env)
if (testLogin) {
  env.DATABASE_URL = 'memory'
  env.AUTH_SECRET ||= randomBytes(32).toString('base64url')
}

const dispatch = createApi({
  db: testLogin ? createMemoryDb() : env.DATABASE_URL ? createPgDb(env.DATABASE_URL) : null,
  env,
  now: () => new Date().toISOString(),
  sendMail: ({ to, code }) => sendLoginCode({
    apiKey: env.RESEND_API_KEY,
    from: env.MAIL_FROM,
    to,
    code,
  }),
  newCode: () => String(randomInt(0, 1_000_000)).padStart(6, '0'),
  newToken: () => randomBytes(32).toString('base64url'),
})

function send(res, status, headers = {}, body = '') {
  res.writeHead(status, { ...security, ...headers })
  res.end(body)
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    function fail(error) {
      req.removeListener('data', onData)
      req.removeListener('end', onEnd)
      req.removeListener('error', fail)
      reject(error)
    }
    function onData(chunk) {
      size += chunk.length
      if (size > limit) {
        const error = new Error('too_large')
        error.code = 'too_large'
        fail(error)
        req.destroy()
        return
      }
      chunks.push(chunk)
    }
    function onEnd() {
      req.removeListener('error', fail)
      resolve(Buffer.concat(chunks).toString('utf8'))
    }
    req.on('data', onData)
    req.on('end', onEnd)
    req.on('error', fail)
  })
}

async function handle(req, res) {
  let path
  try {
    path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  } catch {
    return send(res, 400, { 'content-type': 'text/plain; charset=utf-8' }, 'bad request')
  }
  if (path.includes('\0')) return send(res, 400, { 'content-type': 'text/plain; charset=utf-8' }, 'bad request')
  if (path === '/health') return send(res, 200, { 'content-type': 'application/json' }, '{"status":"ok"}')

  if (path === '/api' || path.startsWith('/api/')) {
    try {
      const skipBody = req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS'
      const bodyText = skipBody ? '' : await readBody(req, BODY_LIMIT)
      const result = await dispatch({
        method: req.method || 'GET',
        path,
        headers: req.headers,
        bodyText,
        https: isHttps(req),
      })
      return send(res, result.status, result.headers, result.body)
    } catch (error) {
      if (error?.code === 'too_large') {
        return send(res, 413, {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
        }, '{"error":"too_large"}')
      }
      console.error(error)
      return send(res, 500, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      }, '{"error":"server_error"}')
    }
  }

  // Resolve the bare root explicitly so it cannot diverge from /index.html
  // when the host applies a separate root-document route.
  let file = path === '/' ? join(root, 'index.html') : normalize(join(root, path))
  // Must be root itself or inside root + separator; a sibling like dist-old must not pass.
  if (file !== root && !file.startsWith(root + sep)) return send(res, 403, { 'content-type': 'text/plain; charset=utf-8' }, 'forbidden')

  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html') } catch { file = join(root, 'index.html') }
  const body = await readFile(file)
  send(res, 200, {
    'content-type': types[extname(file)] || 'application/octet-stream',
    'cache-control': file.startsWith(join(root, 'assets') + sep) ? 'public, max-age=31536000, immutable' : 'no-cache',
  }, body)
}

createServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error(error)
    if (!res.headersSent) send(res, 500, { 'content-type': 'text/plain; charset=utf-8' }, 'error')
    else res.end()
  })
}).listen(port, testLogin ? '127.0.0.1' : undefined, () => {
  console.log(`funfinance listening on ${port}${testLogin ? ' (test/test sign-in on, data kept in memory)' : ''}`)
})
