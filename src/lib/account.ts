import type { Transaction } from '../domain'
import { db, type LocalTransaction } from './db'
import { me, pullTransactions, pushTransactions, requestCode as apiRequestCode, verifyCode as apiVerifyCode, logout as apiLogout, testSignIn as apiTestSignIn } from './api'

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

function accountIdOf(user: { id?: string; email: string }): string {
  return user.id || user.email.toLowerCase()
}

const heldIds = (accountId: string) => db.meta.get(accountId).then((row) => new Set(row?.choice === 'empty' ? row.heldIds : []))

async function mergeServerRows(rows: Transaction[], withheld = new Set<string>()) {
  await db.transaction('rw', db.transactions, async () => {
    for (const row of rows) {
      if (withheld.has(row.id)) continue
      const local = await db.transactions.get(row.id)
      const serverTime = Date.parse(row.updatedAt)
      const localTime = local ? Date.parse(local.updatedAt) : Number.NEGATIVE_INFINITY
      if (!local || serverTime > localTime) {
        await db.transactions.put(row)
      }
    }
  })
}

/** Rows created after the choice, including ones logged while signed out, enqueue on the next sign-in. */
async function enqueueLocal(accountId: string) {
  const held = await heldIds(accountId)
  const now = new Date().toISOString()
  const fresh = (await db.transactions.toArray()).filter((row) => !held.has(row.id))
  if (fresh.length === 0) return
  await db.outbox.bulkPut(fresh.map((row) => ({ id: row.id, op: 'upsert' as const, payload: row, at: now })))
}

async function flushOutbox(accountId: string) {
  const held = await heldIds(accountId)
  const rows = await db.outbox.toArray()
  const blocked = rows.filter((row) => held.has(row.id))
  if (blocked.length > 0) await db.outbox.bulkDelete(blocked.map((row) => row.id))
  const pending = rows.filter((row) => !held.has(row.id) && row.payload)
  if (pending.length === 0) return
  const send = pending.map((row) => row.payload).filter((row): row is LocalTransaction => Boolean(row))
  try {
    for (let i = 0; i < send.length; i += 400) await pushTransactions(send.slice(i, i + 400))
    await db.outbox.bulkDelete(pending.map((row) => row.id))
  } catch {
    // The same ids stay queued for the next signed-in load. IndexedDB is unchanged.
  }
}

async function pullIntoDevice(withheld = new Set<string>()) {
  try {
    await mergeServerRows(await pullTransactions(), withheld)
  } catch {
    // Stay signed in. The next load pulls again.
  }
}

async function prepare(accountId: string): Promise<boolean> {
  const choice = await db.meta.get(accountId)
  if (choice) {
    await enqueueLocal(accountId)
    await flushOutbox(accountId)
    await pullIntoDevice(new Set(choice.heldIds))
    return false
  }
  if ((await db.transactions.count()) === 0) {
    try {
      await mergeServerRows(await pullTransactions())
      await db.meta.put({ accountId, choice: 'bring', heldIds: [], at: new Date().toISOString() })
    } catch {
      // Nothing local, so there is no sheet. Leave the choice unrecorded and retry the pull next time.
    }
    return false
  }
  return true
}

async function signedIn(user: { id?: string; email: string }): Promise<void> {
  const accountId = accountIdOf(user)
  setState({ status: 'signedIn', email: user.email, accountId, choiceNeeded: await prepare(accountId) })
}

export async function checkSession(): Promise<void> {
  try {
    const user = await me()
    if (!user) return setState({ status: 'signedOut' })
    await signedIn(user)
  } catch {
    // The first check has no session to keep, so Sign in stays available.
    // A later connection problem leaves the session the device already has.
    if (state.status === 'checking') setState({ status: 'signedOut' })
  }
}

export async function requestCode(email: string): Promise<boolean> {
  await apiRequestCode(email)
  setState({ status: 'codeSent', email })
  return true
}

export async function verifyCode(email: string, code: string): Promise<boolean> {
  const verified = await apiVerifyCode(email, code)
  const session = await me()
  await signedIn(session ?? verified)
  return true
}

export async function testSignIn(username: string, password: string): Promise<void> {
  const verified = await apiTestSignIn(username, password)
  const session = await me()
  await signedIn(session ?? verified)
}

export async function logOut(): Promise<void> {
  await apiLogout()
  setState({ status: 'signedOut' })
}

export async function chooseEmpty(): Promise<void> {
  if (state.status !== 'signedIn') return
  const ids = (await db.transactions.toCollection().primaryKeys()) as string[]
  const { email, accountId } = state
  await db.meta.put({ accountId, choice: 'empty', heldIds: ids, at: new Date().toISOString() })
  setState({ status: 'signedIn', email, accountId, choiceNeeded: false })
  await flushOutbox(accountId)
}

export async function chooseBring(): Promise<boolean> {
  if (state.status !== 'signedIn') return false
  const rows = await db.transactions.toArray()
  if (rows.length === 0) return false
  const { email, accountId } = state
  try {
    await pushTransactions(rows)
  } catch {
    return false
  }
  // Record the choice only after the follow-up pull finishes. Otherwise the sheet stays open.
  try {
    await mergeServerRows(await pullTransactions())
  } catch {
    return false
  }
  await db.meta.put({ accountId, choice: 'bring', heldIds: [], at: new Date().toISOString() })
  setState({ status: 'signedIn', email, accountId, choiceNeeded: false })
  await flushOutbox(accountId)
  return true
}

export async function syncRow(row: LocalTransaction): Promise<void> {
  if (state.status !== 'signedIn' || state.choiceNeeded || (await heldIds(state.accountId)).has(row.id)) return
  try {
    await pushTransactions([row])
  } catch {
    await db.outbox.put({ id: row.id, op: 'upsert', payload: row, at: new Date().toISOString() })
  }
}

export async function syncDelete(row: LocalTransaction): Promise<void> {
  if (state.status !== 'signedIn' || state.choiceNeeded || (await heldIds(state.accountId)).has(row.id)) return
  const tombstone = row.deletedAt ? row : { ...row, deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
  try {
    await pushTransactions([tombstone])
  } catch {
    await db.outbox.put({ id: row.id, op: 'delete', payload: tombstone, at: new Date().toISOString() })
  }
}

/** Undo has to beat the tombstone, so the server copy gets a newer updatedAt than the local row keeps. */
export async function syncRestore(row: LocalTransaction): Promise<void> {
  if (state.status !== 'signedIn' || state.choiceNeeded || (await heldIds(state.accountId)).has(row.id)) return
  const revived = { ...row, deletedAt: undefined, updatedAt: new Date().toISOString() }
  try {
    await pushTransactions([revived])
  } catch {
    await db.outbox.put({ id: row.id, op: 'upsert', payload: revived, at: revived.updatedAt })
  }
}
