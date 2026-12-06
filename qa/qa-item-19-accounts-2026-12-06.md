# QA report — item 19 accounts, 2026-12-06

## Verdict

**FAIL.** The client gates pass, but the v2-to-v3 IndexedDB migration deletes existing transactions. Server-backed criteria remain untested because this worktree has no Postgres/Resend credentials.

## Checks run

- `npm test`: **PASS**, 12 files / 114 tests.
- `npm run typecheck`: **PASS**.
- `npm run build`: **PASS**.
- `npm run check:tone`: **PASS**.
- Local smoke: **PASS** for signed-out add/reload, exact invalid-email copy, Settings, default Match this device, and the 20-code currency list. The local `/api/me` request correctly has no working backend and reports 500 through Vite.
- Diff scope: **PASS** for no `public/sw.js` or manifest change, and no visible implementation of items 13–18. `git diff --check` passes. The worktree was dirty while Builder-Web was editing it, so final committed diff still needs recheck.

## Failures

1. **A9 / migration data preservation: FAIL.** Reproduced with a real v2 `pocketpal` database containing `migration-seed`; after loading the v3 app, `transactions` contained 0 rows. Root cause is `src/lib/db.ts` v2 upgrade calling `tx.table('transactions').clear()`. Smallest fix: remove that clear operation or migrate v2 rows in place, then add a regression test that seeds v2 rows and asserts they survive v3.

2. **B/S6 Bring and Start empty: NOT PASSABLE yet.** No credentialed server or second browser/account was available, so I could not verify server-side choice recording, held IDs, batch atomicity/retry, or cross-device visibility. These are untested, not inferred passes.

3. **B/S1–S5 and S7–S8: NOT PASSABLE yet.** Real Resend delivery, code expiry/reuse, cookie attributes and reload session, Postgres rows, signed-out no-upload behavior, logout preservation, equal-timestamp merge, and device-only theme/currency isolation require the deployed service or a configured local Postgres/Resend substitute.

4. **C regressions: partial only.** The local UI showed the current-day spend update and future-day values, but I did not complete the named item 6, item 11, item 12, and item 21 acceptance flows on a clean post-migration database. Re-run all four after the migration fix.

## Builder-Web fix request

Remove the v2 transaction clear, add a v2→v3 seeded-row regression test, then provide a clean committed worktree for the full credentialed A/B/C pass. Do not merge, push, or deploy from this QA run.
