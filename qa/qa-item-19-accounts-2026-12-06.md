# QA report — item 19 accounts, 2026-12-06

## Verdict

**FAIL for release readiness.** The fixed client/server code passes every check available locally, but the new migration test does not catch the old destructive implementation. Live Postgres/Resend and real cross-device checks remain untested.

## Verified

- Clean HEAD `0893c76`; no uncommitted changes. `git diff --check` passes.
- `npm test`: **PASS**, 13 files / 116 tests. Typecheck, build, and tone gate: **PASS**.
- Current migration code: a seeded v1 database upgraded through v3 retains `seeded-row` and adds `meta`/`outbox`.
- Old implementation proof: the same v1→v3 harness returns `oldV1ToV3Row: null` because v2 called `transactions.clear()`.
- The committed migration test itself is insufficient: it seeds a database already at v2, so the old v2 upgrade hook is bypassed and that test passes against old code. Change it to seed v1 and upgrade through v3 (or add both v1→v3 and v2→v3 cases).
- Browser smoke: signed-out $5 spend renders grey `−$5.00`, survives reload, and generated no fetch calls to `/api/transactions`. Settings persisted Dark and INR across reload; currency list is exactly the 20 required codes and default Match this device was observed.
- In-memory API check: unauthenticated transaction POST returns 401; request/verify returns 200; `/api/me` survives the session cookie; logout returns 204 with `Max-Age=0`; subsequent `/api/me` returns 401.
- Regression tests for items 6, 11, 12, and 21 are included in the 116-test pass. Committed diff has no service-worker/manifest change and no implementation matching items 13–18.

## Still unverified

Real Resend delivery, Postgres persistence, cookie behavior on the deployed HTTPS service, real reload/private-browser sessions, Bring/Start-empty server-side choice and retry atomicity, cross-device sync, signed-out isolation against a second device, equal-timestamp merge, and device-to-device theme/currency isolation need the live service or configured local Postgres/Resend.

## Required fix

Builder-Web must strengthen `tests/lib/db-migration.test.ts` so it fails against the old code, then rerun the complete QA pass after the live database/email service is available. No merge, push, or deploy was performed.
