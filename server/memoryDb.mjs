function later(incoming, existing) {
  return Date.parse(incoming) > Date.parse(existing)
}

function toClient(row) {
  return {
    id: row.id,
    date: row.date,
    amountCents: row.amountCents,
    category: row.category,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  }
}

export function createMemoryDb() {
  const users = new Map()
  const codes = []
  const sessions = []
  const transactions = new Map()

  return {
    async migrate() {},

    async countRecentCodes(email, sinceIso) {
      const since = Date.parse(sinceIso)
      return codes.filter((code) => code.email === email && Date.parse(code.createdAt) > since).length
    },

    async replaceActiveCode({ email, codeHash, expiresAt, now }) {
      for (const code of codes) {
        if (code.email === email && !code.usedAt) code.usedAt = now
      }
      const row = {
        id: crypto.randomUUID(),
        email,
        codeHash,
        expiresAt,
        usedAt: null,
        attempts: 0,
        createdAt: now,
      }
      codes.push(row)
      return { id: row.id }
    },

    async findActiveCode(email, now) {
      const instant = Date.parse(now)
      const live = codes
        .filter((code) => code.email === email && !code.usedAt && Date.parse(code.expiresAt) > instant)
        .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
      const code = live.at(-1)
      if (!code) return null
      return { id: code.id, codeHash: code.codeHash, attempts: code.attempts }
    },

    async recordFailure(id, now) {
      const code = codes.find((item) => item.id === id)
      if (!code || code.usedAt) return
      code.attempts += 1
      if (code.attempts >= 5) code.usedAt = now
    },

    async invalidateCode(id, now) {
      const code = codes.find((item) => item.id === id)
      if (code && !code.usedAt) code.usedAt = now
    },

    async consumeCodeAndOpenSession({ codeId, email, tokenHash, expiresAt, now }) {
      const code = codes.find((item) => item.id === codeId)
      if (!code || code.usedAt) return null
      code.usedAt = now
      let user = users.get(email)
      if (!user) {
        user = { id: crypto.randomUUID(), email }
        users.set(email, user)
      }
      sessions.push({
        id: crypto.randomUUID(),
        userId: user.id,
        tokenHash,
        expiresAt,
        email: user.email,
      })
      return { id: user.id, email: user.email }
    },

    async readSession(tokenHash, now) {
      const instant = Date.parse(now)
      const session = sessions.find((item) => item.tokenHash === tokenHash && Date.parse(item.expiresAt) > instant)
      if (!session) return null
      return { sessionId: session.id, userId: session.userId, email: session.email }
    },

    async slideSession(sessionId, expiresAt, now) {
      const session = sessions.find((item) => item.id === sessionId && Date.parse(item.expiresAt) > Date.parse(now))
      if (!session) return false
      session.expiresAt = expiresAt
      return true
    },

    async deleteSessionByHash(tokenHash) {
      const index = sessions.findIndex((item) => item.tokenHash === tokenHash)
      if (index >= 0) sessions.splice(index, 1)
    },

    async listTransactions(userId) {
      return [...transactions.values()]
        .filter((row) => row.userId === userId)
        .sort((a, b) => {
          const byTime = Date.parse(a.updatedAt) - Date.parse(b.updatedAt)
          if (byTime !== 0) return byTime
          return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
        })
        .map(toClient)
    },

    async applyTransactions(userId, rows) {
      const snapshot = new Map(transactions)
      try {
        let accepted = 0
        for (const row of rows) {
          const key = `${userId}:${row.id}`
          const existing = transactions.get(key)
          if (!existing) {
            transactions.set(key, { ...row, userId })
            accepted += 1
            continue
          }
          if (later(row.updatedAt, existing.updatedAt)) {
            transactions.set(key, { ...row, userId })
            accepted += 1
          }
        }
        return { accepted }
      } catch (error) {
        transactions.clear()
        for (const [key, value] of snapshot) transactions.set(key, value)
        throw error
      }
    },
  }
}
