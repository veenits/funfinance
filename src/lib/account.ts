import type { Transaction } from '../domain'
import { db, type LocalTransaction } from './db'
import { me, pullTransactions, pushTransactions, requestCode as apiRequestCode, verifyCode as apiVerifyCode, logout as apiLogout } from './api'

export type AccountState =
  | { status: 'checking' }
  | { status: 'signedOut' }
  | { status: 'codeSent'; email: string }
  | { status: 'signedIn'; email: string; accountId: string; choiceNeeded: boolean }

type Listener = (state: AccountState) => void
let state: AccountState = { status: 'checking' }
const listeners = new Set<Listener>()
function setState(next: AccountState) { state = next; listeners.forEach((listener) => listener(state)) }
export function getAccountState(): AccountState { return state }
export function subscribeAccount(listener: Listener): () => void { listeners.add(listener); return () => listeners.delete(listener) }

const accountKey = (email: string) => email.toLowerCase()
const heldIds = (accountId: string) => db.meta.get(accountId).then((row) => new Set(row?.choice === 'empty' ? row.heldIds : []))

async function mergeServerRows(rows: Transaction[], withheld = new Set<string>()) {
  await db.transaction('rw', db.transactions, async () => {
    for (const row of rows) {
      if (withheld.has(row.id)) continue
      const local = await db.transactions.get(row.id)
      if (!local || row.updatedAt > local.updatedAt) {
        if ('deletedAt' in row && row.deletedAt) await db.transactions.delete(row.id)
        else await db.transactions.put(row)
      }
    }
  })
}

async function flushOutbox(accountId: string) {
  const held = await heldIds(accountId)
  const rows = await db.outbox.toArray()
  const send = rows.filter((row) => !held.has(row.id)).map((row) => row.payload).filter((row): row is LocalTransaction => Boolean(row))
  if (!send.length) return
  try {
    await pushTransactions(send)
    await db.outbox.bulkDelete(rows.filter((row) => send.some((item) => item.id === row.id)).map((row) => row.id))
  } catch { /* retry on the next signed-in load or write */ }
}

async function prepare(accountId: string): Promise<boolean> {
  const choice = await db.meta.get(accountId)
  const rows = await db.transactions.toArray()
  if (choice) { await flushOutbox(accountId); await mergeServerRows(await pullTransactions(), new Set(choice.heldIds)); return false }
  if (rows.length === 0) {
    await mergeServerRows(await pullTransactions())
    await db.meta.put({ accountId, choice: 'bring', heldIds: [], at: new Date().toISOString() })
    return false
  }
  return true
}

export async function checkSession(): Promise<void> {
  try {
    const user = await me()
    if (!user) return setState({ status: 'signedOut' })
    setState({ status: 'signedIn', email: user.email, accountId: user.id, choiceNeeded: await prepare(user.id) })
  } catch { setState({ status: 'signedOut' }) }
}
export async function requestCode(email: string): Promise<boolean> { await apiRequestCode(email); setState({ status: 'codeSent', email }); return true }
export async function verifyCode(email: string, code: string): Promise<boolean> {
  const user = await apiVerifyCode(email, code)
  const session = await me()
  if (!session) throw new Error('session unavailable')
  setState({ status: 'signedIn', email: user.email, accountId: session.id, choiceNeeded: await prepare(session.id) })
  return true
}
export async function logOut(): Promise<void> { await apiLogout(); setState({ status: 'signedOut' }) }
export async function chooseEmpty(email: string): Promise<void> {
  const ids = await db.transactions.toCollection().primaryKeys() as string[]
  const current = state.status === 'signedIn' ? state : null
  await db.meta.put({ accountId: current?.accountId ?? accountKey(email), choice: 'empty', heldIds: ids, at: new Date().toISOString() })
  setState({ status: 'signedIn', email, accountId: current?.accountId ?? accountKey(email), choiceNeeded: false }); await flushOutbox(current?.accountId ?? accountKey(email))
}
export async function chooseBring(email: string): Promise<boolean> {
  const rows = await db.transactions.toArray()
  try {
    await pushTransactions(rows)
    const accountId = state.status === 'signedIn' ? state.accountId : accountKey(email)
    await db.meta.put({ accountId, choice: 'bring', heldIds: [], at: new Date().toISOString() })
    await mergeServerRows(await pullTransactions())
    setState({ status: 'signedIn', email, accountId, choiceNeeded: false }); await flushOutbox(accountId)
    return true
  } catch { return false }
}
export async function syncRow(row: LocalTransaction): Promise<void> {
  if (state.status !== 'signedIn' || state.choiceNeeded || (await heldIds(state.accountId)).has(row.id)) return
  try { await pushTransactions([row]) } catch { await db.outbox.put({ id: row.id, op: 'upsert', payload: row, at: new Date().toISOString() }) }
}
export async function syncDelete(row: LocalTransaction): Promise<void> {
  if (state.status !== 'signedIn' || state.choiceNeeded || (await heldIds(state.accountId)).has(row.id)) return
  const tombstone = { ...row, deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
  try { await pushTransactions([tombstone]) } catch { await db.outbox.put({ id: row.id, op: 'delete', payload: tombstone, at: new Date().toISOString() }) }
}
