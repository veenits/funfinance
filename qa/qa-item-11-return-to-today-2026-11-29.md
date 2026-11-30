# QA verdict — item 11 ("Return to today")

Branch: `item-11-return-to-today`
Commit tested: `650cf9e` ("Item 11: Return to today — today marker and Go-to-today nav"), off `main` at `f9c9f05`.

Environment: isolated git worktree at `/tmp/qa-item-11-650cf9e` (detached HEAD `650cf9e`, fresh `npm ci`), built-in browser against a scratch Vite dev server, fresh `localStorage` for each scenario. Used a worktree, not the shared repo's checked-out branch, because Builder-Web is actively committing on the shared tree (its `HEAD` moved from `650cf9e` to `5a6eefa` during this session — this verdict covers `650cf9e` only, the commit named in the brief). No merge, deploy, push, or branch was made; the worktree and scratch dev server were removed after testing.

## Verdict

**PASS for item 11's six acceptance criteria and all named regressions.** No criterion is UNVERIFIED in a way that holds release; one item (mobile-keyboard scroll-lock) is flagged below as untouched-but-not-fully-stress-tested, same caveat as my prior passing report for that item, not a new concern raised by this commit.

## Diff scope

`git diff f9c9f05 650cf9e --stat` matches Chief's claim exactly: `package-lock.json`, `package.json`, `src/App.tsx`, `src/components/CalendarGrid.tsx`, `src/components/MonthNav.tsx`, `src/copy.ts`, `tests/components/item-11-return-to-today.test.tsx`, `vite.config.ts`. Confirmed `src/styles.css`, `public/sw.js`, `public/manifest.json`, `index.html`, `src/components/QuickAddSheet.tsx` are untouched (`git diff` empty for all five). `src/styles.css` still contains `max-height: calc(100dvh - 1rem)`.

## Automated checks

| Check | Result |
|---|---|
| `npm test` | **102/102 passing**, 10 test files (all 9 pre-existing `.ts` files still collected and passing, plus the new `.tsx` file) |
| `npm run typecheck` | **PASS**, no errors |
| `npm run build` | **PASS**, clean production build |
| `npm run check:tone` (bundle-level gate) | **PASS** — 4 files scanned, 0 matches |
| `npm audit` (post `npm ci`) | **0 vulnerabilities** — `jsdom` added no new findings |

## jsdom test-setup review

- `vite.config.ts` diff is one line: `include` gained `'tests/**/*.test.tsx'` alongside the existing `'tests/**/*.test.ts'`. The global `test.environment` is still `'node'`.
- The only `.tsx` test file, `tests/components/item-11-return-to-today.test.tsx`, opens with `// @vitest-environment jsdom`, overriding the environment for that file only — every other test file still runs under `node`.
- `package.json` adds `jsdom` as a dev dependency only; no runtime dependency changed. (The diff also incidentally fixes `description`'s mojibake em dash — cosmetic, out of scope.)
- Nothing is skipped or masked: the 9 pre-existing files' test counts are unchanged from before this commit, and the new file adds its own tests on top (102 total vs. the prior suite's count).

## Item 11 acceptance criteria — verified against the rendered DOM

All six checked live, reading `aria-current`, `aria-pressed`, and computed `className` directly off `document.querySelector('[data-date=...]')`, not from source inspection.

1. **PASS.** On the current month (fresh storage, Nov 2026), `[data-date="2026-11-29"]` has `aria-current="date"`; no other day cell in the grid has it. Accessible name read `"November 29, today, 0 dollars"` (and later `"November 29, today, minus 5 dollars"` once a spend existed) — contains "today" in both cases.
2. **PASS**, all three sub-cases: (a) today not selected → `ariaCurrent="date"`, `ariaPressed="false"`, class list has `ring-teal-700`, no `ring-stone-800`. (b) a different day selected (Nov 15) → `ariaPressed="true"`, no `aria-current`, `ring-stone-800` present, no teal ring. (c) today itself selected → `ariaCurrent="date"` **and** `ariaPressed="true"` both set, `ring-stone-800` present, `ring-teal-700` absent (only the stone ring shows).
3. **PASS.** On the current month, the nav shows a plain `<span>` containing the text `Today` (not a button, not clickable), and `document.querySelectorAll('button[aria-label="Go to today"]')` returns 0.
4. **PASS.** Navigated to October: no cell anywhere has `aria-current="date"`; a `<button aria-label="Go to today">` appears, measured `90.98 × 44` CSS px (≥ 44×44); the static `Today` span is simultaneously absent.
5. **PASS.** From October with Nov 15 selected (`aria-pressed="true"`), clicking `Go to today`: returned to "November 2026", the October day-detail panel/selection closed, no cell anywhere has `aria-pressed="true"` afterward, and Nov 29 again matches checks 1–2 (`aria-current="date"`, teal ring, not pressed).
6. **PASS.** `Previous month` / `Next month` buttons keep those exact `aria-label`s. Clicking `Next month` while Nov 15 was selected closed its detail panel (selection cleared) on the December view.

## Item 6 regression — the exact check that failed on `63d7d38`

Fresh storage, current month, no income anywhere, added a $5.00 Food spend dated today (Nov 29) via the Advanced-entry form (still labeled "Add a transaction" on this branch — unchanged, that relabel is item 15's job, not 11's).

- Visible cell value: **`−$5.00`** (signed, grey) — not `—`.
- Accessible name: **`"November 29, today, minus 5 dollars"`** — exact match to the brief, not an em dash.
- `data-state`: **`"neutral"`** (grey, not red/green).
- Colour-key neutral entry: **`"$0.00 Right on it"`** — not `"— Right on it"`.
- Reload (item 1 smoke test): all of the above held after a full page reload — the spend, its signed value, and its accessible name all persisted.

**This regression is fixed on `650cf9e`; it does not reproduce the `63d7d38` defect.**

## Other regressions named in the brief

| Item | Check | Result |
|---|---|---|
| 1 (smoke) | Add a spend, day changes colour/value, reload, still there | **PASS** — covered above |
| 3 | Quick-add sheet opens focused on `#quick-amount`; closing via Escape returns focus to the floating `Add to today` button | **PASS** — `document.activeElement.id === 'quick-amount'` on open; after Escape, `document.activeElement.getAttribute('aria-label') === 'Add to today'` (not `<body>`) |
| 4 | "Add on this day" fixes the sheet's date to that day, not today | **PASS** — opened from Nov 10, sheet heading read `"Add to Tue, Nov 10"`; saved $3 Food landed on `2026-11-10` (`−$3.00`), Nov 29 unaffected |
| 5 | Undo restores within 5 seconds | **PASS** — deleted the Food row on Nov 29, clicked the `Deleted · Undo` toast's Undo button immediately, confirmed the `Edit Food` / `Delete Food` controls reappeared in the day panel (spend restored) |
| 9 | "Where it went" aggregates across days | **PASS** — after the Nov 10 ($3) and Nov 29 ($5) Food spends, "Where it went" read `Food $8.00 (100%)` |
| 10 | "Left this month" line, template unchanged | **PASS** — after $1,000 Pay income, read `"$992.00 left this month · $496.xx a day for the rest of the month"`, matching the `f9c9f05` template; today line read `"$28.33 left today"` |
| Mobile keyboard fix | `.pp-sheet` max-height cap, body scroll lock, scroll position | **PASS with a caveat, not a hold** — `.pp-sheet` computed `max-height: 704px` at a 720px-tall viewport, exactly `calc(100dvh - 1rem)`; `document.body` computed `overflow: hidden` while the sheet was open. One caveat: when I deliberately issued a synthetic scroll command while the sheet was open, `window.scrollY` still moved (710 → 946) despite `body { overflow: hidden }`, because `<html>` itself remains `overflow: visible` — this CSS is byte-identical to `f9c9f05` (confirmed via `git diff`, this item doesn't touch `styles.css`), so it is not a regression introduced here. My own prior passing report for this exact mechanism (`qa/qa-mobile-keyboard-rebased-2026-11-29.md`) only checked that scroll position stayed at zero without attempting to actively scroll, and noted the mounted browser has no real touch/keyboard emulator — that same limitation applies here and is carried over, not newly introduced. Not a release hold for item 11. |

## What stays unverified

- Real-device touch/on-screen-keyboard behavior for the mobile sheet (no physical device or touch emulator available here, same limitation as the prior keyboard-fix report).
- Items 12–18 were not tested; they are explicitly out of scope for item 11 and still queued per the backlog.
- The live Render deployment was not touched or rechecked (no deploy was authorized or performed).
- The branch has since advanced past `650cf9e` to `5a6eefa` on the shared tree (Builder-Web is still working); this verdict applies to `650cf9e` only and does not cover whatever changed since.

**Release recommendation: item 11 at `650cf9e` is ready to proceed to Chief for push/deploy**, pending Chief's own process — nothing here blocks it.
