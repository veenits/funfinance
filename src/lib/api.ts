import type { Transaction } from '../domain'

/**
 * Item 19 server calls. Same origin, on the existing Node process (architect-item-19-storage.md).
 * The session cookie is HttpOnly — the browser attaches it automatically with `credentials: 'include'`;
 * this module never reads or names the cookie itself.
 */

export class ApiError extends Error {
  constructor(public status: number) {
    super(`API ${status}`)
  }
}

async function call(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path, { ...init, credentials: 'include' })
  if (!res.ok) throw new ApiError(res.status)
  return res
}

/** Always `{ ok: true }` — never reveals whether the address already has an account. */
export async function requestCode(email: string): Promise<void> {
  await call('/api/auth/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
}

/** Sets the session cookie on success. Never touches transactions. */
export async function verifyCode(email: string, code: string): Promise<{ email: string }> {
  const res = await call('/api/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  })
  return res.json()
}

/** Local test account only. The server answers 404 unless it was started with TEST_LOGIN=1. */
export async function testSignIn(username: string, password: string): Promise<{ email: string }> {
  const res = await call('/api/auth/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  return res.json()
}

/** Clears the session cookie only. */
export async function logout(): Promise<void> {
  await call('/api/auth/logout', { method: 'POST' })
}

/** `{ email }` if signed in, or `null` on a 401 — any other failure (network) throws. */
export async function me(): Promise<{ id: string; email: string } | null> {
  const res = await fetch('/api/me', { credentials: 'include' })
  if (res.status === 401) return null
  if (!res.ok) throw new ApiError(res.status)
  return res.json()
}

export type ServerTransaction = Transaction & { deletedAt?: string | null }

export async function pullTransactions(): Promise<ServerTransaction[]> {
  const res = await call('/api/transactions')
  const body = (await res.json()) as { transactions?: ServerTransaction[] }
  return body.transactions ?? []
}

/** One all-or-nothing batch — the Bring button, or the signed-in outbox. */
export async function pushTransactions(rows: ServerTransaction[]): Promise<void> {
  await call('/api/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transactions: rows }),
  })
}
