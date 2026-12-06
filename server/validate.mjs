const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export const CATEGORIES = new Set([
  'pay', 'sideGig', 'gift', 'otherIn',
  'food', 'groceries', 'transport', 'homeBills', 'shopping', 'fun', 'otherOut',
])

export const MAX_BATCH = 2000

export function normalizeEmail(value) {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (email.length === 0 || email.length > 254) return null
  if (!EMAIL.test(email)) return null
  return email
}

export function normalizeCode(value) {
  if (typeof value !== 'string' || !/^\d{6}$/.test(value)) return null
  return value
}

function isIsoDate(value) {
  if (typeof value !== 'string') return false
  const match = DATE.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function isTimestamp(value) {
  return typeof value === 'string' && value.includes('T') && Number.isFinite(Date.parse(value))
}

export function validateTransaction(row) {
  if (!row || typeof row !== 'object') return null
  if (typeof row.id !== 'string' || !UUID.test(row.id)) return null
  if (!isIsoDate(row.date)) return null
  if (!Number.isInteger(row.amountCents) || row.amountCents < 1 || row.amountCents > 99_999_999) return null
  if (!CATEGORIES.has(row.category)) return null
  if (!isTimestamp(row.createdAt) || !isTimestamp(row.updatedAt)) return null
  if (row.deletedAt != null && !isTimestamp(row.deletedAt)) return null
  return {
    id: row.id,
    date: row.date,
    amountCents: row.amountCents,
    category: row.category,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt ?? null,
  }
}

export function validateBatch(body) {
  if (!body || typeof body !== 'object' || !Array.isArray(body.transactions)) return { error: 'invalid_transaction' }
  if (body.transactions.length > MAX_BATCH) return { error: 'batch_too_large' }
  const rows = []
  const seen = new Set()
  for (const item of body.transactions) {
    const row = validateTransaction(item)
    if (!row || seen.has(row.id)) return { error: 'invalid_transaction' }
    seen.add(row.id)
    rows.push(row)
  }
  return { rows }
}
