// Item 19: /api dispatch. Mounted by server.mjs before the static fallback.
import { randomBytes, randomInt, createHmac, randomUUID } from 'node:crypto';

let pool;
try {
  if (process.env.DATABASE_URL) {
    const { Pool } = await import('pg');
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3, ssl: { rejectUnauthorized: false } });
    await pool.query(`
      BEGIN;
      CREATE TABLE IF NOT EXISTS users (
        id uuid PRIMARY KEY,
        email text UNIQUE NOT NULL,
        created_at timestamptz NOT NULL
      );
      CREATE TABLE IF NOT EXISTS login_codes (
        id uuid PRIMARY KEY,
        email text NOT NULL,
        code_hash text NOT NULL,
        expires_at timestamptz NOT NULL,
        used_at timestamptz,
        created_at timestamptz NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash text PRIMARY KEY,
        user_id uuid NOT NULL REFERENCES users (id),
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL
      );
      CREATE TABLE IF NOT EXISTS transactions (
        user_id uuid NOT NULL REFERENCES users (id),
        id text NOT NULL,
        date text NOT NULL,
        amount_cents integer NOT NULL,
        category text NOT NULL,
        created_at timestamptz NOT NULL,
        updated_at timestamptz NOT NULL,
        deleted_at timestamptz,
        PRIMARY KEY (user_id, id)
      );
      COMMIT;
    `);
  }
} catch (err) {
  console.error('db_init_failed', err);
  pool = undefined;
}

const COOKIE_NAME = 'ff_session';
const MAX_AGE = 2592000; // 30 days, seconds
const CATEGORIES = new Set([
  'pay', 'sideGig', 'gift', 'otherIn',
  'food', 'groceries', 'transport', 'homeBills', 'shopping', 'fun', 'otherOut',
]);

function hmac(msg) {
  return createHmac('sha256', process.env.AUTH_SECRET || '').update(msg).digest('hex');
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i === -1) continue;
    out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

function setCookie(res, value, { clear = false, secure } = {}) {
  const maxAge = clear ? 0 : MAX_AGE;
  const flags = [`${COOKIE_NAME}=${value}`, 'HttpOnly', 'SameSite=Lax', 'Path=/', `Max-Age=${maxAge}`];
  if (secure) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

function json(res, status, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json', ...extraHeaders });
  res.end(payload);
}

function normalizeEmail(raw) {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (email.length === 0 || email.length > 254) return null;
  const at = email.indexOf('@');
  if (at <= 0 || email.indexOf('@', at + 1) !== -1) return null;
  const domain = email.slice(at + 1);
  if (!domain.includes('.')) return null;
  return email;
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return null;
  }
}

async function currentUser(req) {
  if (!pool) return null;
  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies[COOKIE_NAME];
  if (!raw) return null;
  const tokenHash = hmac(raw);
  const { rows } = await pool.query(
    `SELECT s.token_hash, u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [tokenHash],
  );
  if (rows.length === 0) return null;
  return { tokenHash: rows[0].token_hash, userId: rows[0].id, email: rows[0].email };
}

async function slideSession(tokenHash) {
  await pool.query(`UPDATE sessions SET expires_at = now() + interval '30 days' WHERE token_hash = $1`, [tokenHash]);
}

async function sendCode(email, code) {
  const from = process.env.MAIL_FROM;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !from) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from,
        to: email,
        subject: 'Your Fun Finance code',
        text: `Your Fun Finance code is ${code}. It expires in 10 minutes.`,
      }),
    });
    if (!res.ok) return false;
    return true;
  } catch {
    return false;
  }
}

function isSecure(req) {
  return req.headers['x-forwarded-proto'] === 'https';
}

export async function handleApi(req, res, pathname) {
  if (!pool) {
    return json(res, 503, { error: 'unavailable' });
  }

  if (!process.env.AUTH_SECRET || !process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
    return json(res, 503, { error: 'unavailable' });
  }

  if (pathname === '/api/auth/request' && req.method === 'POST') {
    const body = await readBody(req);
    const email = body ? normalizeEmail(body.email) : null;
    if (!email) return json(res, 400, { error: 'email' });

    const { rows: recent } = await pool.query(
      `SELECT count(*) FROM login_codes WHERE email = $1 AND created_at > now() - interval '1 hour'`,
      [email],
    );
    if (Number(recent[0].count) >= 5) return json(res, 200, { ok: true });

    await pool.query(
      `UPDATE login_codes SET used_at = now() WHERE email = $1 AND used_at IS NULL`,
      [email],
    );
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await pool.query(
      `INSERT INTO login_codes (id, email, code_hash, expires_at, created_at)
       VALUES ($1, $2, $3, now() + interval '10 minutes', now())`,
      [randomUUID(), email, hmac(`${email}:${code}`)],
    );
    if (process.env.AUTH_LOG_CODES === '1') console.log('login_code', email, code);
    if (!(await sendCode(email, code))) return json(res, 503, { error: 'unavailable' });
    return json(res, 200, { ok: true });
  }

  if (pathname === '/api/auth/verify' && req.method === 'POST') {
    const body = await readBody(req);
    const email = body ? normalizeEmail(body.email) : null;
    const code = body && typeof body.code === 'string' ? body.code : '';
    if (!/^\d{6}$/.test(code)) return json(res, 400, { error: 'code' });
    if (!email) return json(res, 401, { error: 'code' });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        `SELECT id FROM login_codes
         WHERE email = $1 AND used_at IS NULL AND expires_at > now() AND code_hash = $2
         ORDER BY created_at DESC LIMIT 1`,
        [email, hmac(`${email}:${code}`)],
      );
      if (rows.length === 0) {
        await client.query('ROLLBACK');
        return json(res, 401, { error: 'code' });
      }
      await client.query(`UPDATE login_codes SET used_at = now() WHERE id = $1`, [rows[0].id]);

      let { rows: userRows } = await client.query(`SELECT id FROM users WHERE email = $1`, [email]);
      let userId;
      if (userRows.length === 0) {
        userId = randomUUID();
        await client.query(`INSERT INTO users (id, email, created_at) VALUES ($1, $2, now())`, [userId, email]);
      } else {
        userId = userRows[0].id;
      }

      const raw = randomBytes(32).toString('base64url');
      await client.query(
        `INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES ($1, $2, now() + interval '30 days', now())`,
        [hmac(raw), userId],
      );
      await client.query('COMMIT');
      setCookie(res, raw, { secure: isSecure(req) });
      return json(res, 200, { email });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    const cookies = parseCookies(req.headers.cookie);
    const raw = cookies[COOKIE_NAME];
    if (raw) await pool.query(`DELETE FROM sessions WHERE token_hash = $1`, [hmac(raw)]);
    setCookie(res, '', { clear: true, secure: isSecure(req) });
    res.writeHead(204);
    return res.end();
  }

  if (pathname === '/api/me' && req.method === 'GET') {
    const user = await currentUser(req);
    if (!user) return json(res, 401, { error: 'session' });
    await slideSession(user.tokenHash);
    return json(res, 200, { id: user.userId, email: user.email });
  }

  if (pathname === '/api/transactions' && req.method === 'POST') {
    const user = await currentUser(req);
    if (!user) return json(res, 401, { error: 'session' });
    const body = await readBody(req);
    const list = body ? body.transactions : null;
    if (!Array.isArray(list) || list.length === 0 || list.length > 500) {
      return json(res, 400, { error: 'row', index: 0 });
    }
    for (let i = 0; i < list.length; i++) {
      const row = list[i];
      const idOk = typeof row?.id === 'string' && row.id.length >= 1 && row.id.length <= 64 && /^[A-Za-z0-9_-]+$/.test(row.id);
      const dateOk = typeof row?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.date);
      const amountOk = typeof row?.amountCents === 'number' && Number.isInteger(row.amountCents) && row.amountCents >= 1 && row.amountCents <= 99_999_999;
      const categoryOk = CATEGORIES.has(row?.category);
      const createdOk = typeof row?.createdAt === 'string' && !Number.isNaN(Date.parse(row.createdAt));
      const updatedOk = typeof row?.updatedAt === 'string' && !Number.isNaN(Date.parse(row.updatedAt));
      const deletedOk = row?.deletedAt === undefined || row?.deletedAt === null || (typeof row.deletedAt === 'string' && !Number.isNaN(Date.parse(row.deletedAt)));
      if (!idOk || !dateOk || !amountOk || !categoryOk || !createdOk || !updatedOk || !deletedOk) {
        return json(res, 400, { error: 'row', index: i });
      }
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const row of list) {
        await client.query(
          `INSERT INTO transactions (user_id, id, date, amount_cents, category, created_at, updated_at, deleted_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (user_id, id) DO UPDATE SET
             date = EXCLUDED.date, amount_cents = EXCLUDED.amount_cents, category = EXCLUDED.category,
             created_at = EXCLUDED.created_at, updated_at = EXCLUDED.updated_at, deleted_at = EXCLUDED.deleted_at
           WHERE EXCLUDED.updated_at > transactions.updated_at`,
          [user.userId, row.id, row.date, row.amountCents, row.category, row.createdAt, row.updatedAt, row.deletedAt ?? null],
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    return json(res, 200, { ok: true });
  }

  if (pathname === '/api/transactions' && req.method === 'GET') {
    const user = await currentUser(req);
    if (!user) return json(res, 401, { error: 'session' });
    const url = new URL(req.url, 'http://x');
    const since = url.searchParams.get('since');
    if (since !== null && Number.isNaN(Date.parse(since))) return json(res, 400, { error: 'since' });

    const { rows } = since
      ? await pool.query(
          `SELECT id, date, amount_cents, category, created_at, updated_at, deleted_at FROM transactions
           WHERE user_id = $1 AND updated_at > $2 ORDER BY updated_at ASC, id ASC`,
          [user.userId, since],
        )
      : await pool.query(
          `SELECT id, date, amount_cents, category, created_at, updated_at, deleted_at FROM transactions
           WHERE user_id = $1 ORDER BY updated_at ASC, id ASC`,
          [user.userId],
        );

    return json(res, 200, {
      transactions: rows.map((r) => ({
        id: r.id,
        date: r.date,
        amountCents: r.amount_cents,
        category: r.category,
        createdAt: r.created_at.toISOString(),
        updatedAt: r.updated_at.toISOString(),
        deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
      })),
    });
  }

  return json(res, 404, { error: 'not_found' });
}
