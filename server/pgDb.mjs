import pg from 'pg'

const { Pool } = pg

const STATEMENTS = [
  `create table if not exists users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists login_codes (
    id uuid primary key default gen_random_uuid(),
    email text not null,
    code_hash text not null,
    expires_at timestamptz not null,
    used_at timestamptz,
    attempts integer not null default 0,
    created_at timestamptz not null default now()
  )`,
  `alter table login_codes add column if not exists attempts integer not null default 0`,
  `create index if not exists login_codes_email_created_idx on login_codes (email, created_at desc)`,
  `create table if not exists sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users (id) on delete cascade,
    token_hash text not null unique,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists transactions (
    user_id uuid not null references users (id) on delete cascade,
    id text not null,
    date text not null,
    amount_cents integer not null,
    category text not null,
    created_at timestamptz not null,
    updated_at timestamptz not null,
    deleted_at timestamptz,
    primary key (user_id, id)
  )`,
]

function iso(value) {
  if (value == null) return null
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

async function transaction(pool, run) {
  const client = await pool.connect()
  try {
    await client.query('begin')
    const result = await run(client)
    await client.query('commit')
    return result
  } catch (error) {
    try { await client.query('rollback') } catch { /* the original error is the one to throw */ }
    throw error
  } finally {
    client.release()
  }
}

export function createPgDb(connectionString) {
  const local = /localhost|127\.0\.0\.1/.test(connectionString)
  const pool = new Pool({
    connectionString,
    max: 5,
    ssl: local ? undefined : { rejectUnauthorized: false },
  })
  let migrated = null

  return {
    async migrate() {
      if (!migrated) {
        migrated = (async () => {
          for (const statement of STATEMENTS) await pool.query(statement)
        })().catch((error) => {
          migrated = null
          throw error
        })
      }
      await migrated
    },

    async countRecentCodes(email, sinceIso) {
      const result = await pool.query(
        'select count(*)::int as n from login_codes where email = $1 and created_at > $2',
        [email, sinceIso],
      )
      return result.rows[0].n
    },

    async replaceActiveCode({ email, codeHash, expiresAt, now }) {
      return transaction(pool, async (client) => {
        await client.query(
          'update login_codes set used_at = $2 where email = $1 and used_at is null',
          [email, now],
        )
        const inserted = await client.query(
          `insert into login_codes (email, code_hash, expires_at, created_at)
           values ($1, $2, $3, $4) returning id`,
          [email, codeHash, expiresAt, now],
        )
        return { id: inserted.rows[0].id }
      })
    },

    async findActiveCode(email, now) {
      const result = await pool.query(
        `select id, code_hash, attempts
         from login_codes
         where email = $1 and used_at is null and expires_at > $2
         order by created_at desc
         limit 1`,
        [email, now],
      )
      const row = result.rows[0]
      if (!row) return null
      return { id: row.id, codeHash: row.code_hash, attempts: row.attempts }
    },

    async recordFailure(id, now) {
      await pool.query(
        `update login_codes
         set attempts = attempts + 1,
             used_at = case when attempts + 1 >= 5 then $2::timestamptz else used_at end
         where id = $1 and used_at is null`,
        [id, now],
      )
    },

    async invalidateCode(id, now) {
      await pool.query(
        'update login_codes set used_at = $2 where id = $1 and used_at is null',
        [id, now],
      )
    },

    async consumeCodeAndOpenSession({ codeId, email, tokenHash, expiresAt, now }) {
      return transaction(pool, async (client) => {
        const used = await client.query(
          'update login_codes set used_at = $2 where id = $1 and used_at is null returning id',
          [codeId, now],
        )
        if (used.rowCount === 0) return null
        const user = await client.query(
          `insert into users (email) values ($1)
           on conflict (email) do update set email = users.email
           returning id, email`,
          [email],
        )
        await client.query(
          'insert into sessions (user_id, token_hash, expires_at) values ($1, $2, $3)',
          [user.rows[0].id, tokenHash, expiresAt],
        )
        return { id: user.rows[0].id, email: user.rows[0].email }
      })
    },

    async readSession(tokenHash, now) {
      const result = await pool.query(
        `select s.id as session_id, u.id as user_id, u.email
         from sessions s
         join users u on u.id = s.user_id
         where s.token_hash = $1 and s.expires_at > $2`,
        [tokenHash, now],
      )
      const row = result.rows[0]
      if (!row) return null
      return { sessionId: row.session_id, userId: row.user_id, email: row.email }
    },

    async slideSession(sessionId, expiresAt, now) {
      const result = await pool.query(
        'update sessions set expires_at = $2 where id = $1 and expires_at > $3',
        [sessionId, expiresAt, now],
      )
      return result.rowCount === 1
    },

    async deleteSessionByHash(tokenHash) {
      await pool.query('delete from sessions where token_hash = $1', [tokenHash])
    },

    async listTransactions(userId) {
      const result = await pool.query(
        `select id, date, amount_cents, category, created_at, updated_at, deleted_at
         from transactions
         where user_id = $1
         order by updated_at asc, id asc`,
        [userId],
      )
      return result.rows.map((row) => ({
        id: row.id,
        date: row.date,
        amountCents: row.amount_cents,
        category: row.category,
        createdAt: iso(row.created_at),
        updatedAt: iso(row.updated_at),
        deletedAt: iso(row.deleted_at),
      }))
    },

    async applyTransactions(userId, rows) {
      return transaction(pool, async (client) => {
        let accepted = 0
        for (const row of rows) {
          const result = await client.query(
            `insert into transactions
               (user_id, id, date, amount_cents, category, created_at, updated_at, deleted_at)
             values ($1, $2, $3, $4, $5, $6, $7, $8)
             on conflict (user_id, id) do update set
               date = excluded.date,
               amount_cents = excluded.amount_cents,
               category = excluded.category,
               created_at = excluded.created_at,
               updated_at = excluded.updated_at,
               deleted_at = excluded.deleted_at
             where transactions.updated_at < excluded.updated_at`,
            [userId, row.id, row.date, row.amountCents, row.category, row.createdAt, row.updatedAt, row.deletedAt],
          )
          accepted += result.rowCount
        }
        return { accepted }
      })
    },
  }
}
