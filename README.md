# Fun Finance

A calendar of your money. The month's income is spread evenly as a daily allowance; each past day is green
(spent less), red (spent more) or grey (exactly on it). Local-only: no account, no server, no bank link.

- Spec: `/Users/veenit/minimax/pm-spec.md` · Plan: `architect-stack.md` · Data contract: `pocketpal-data-contract.md`
- All maths lives in `src/domain/` (pure TypeScript, shared with the future mobile app). UI imports only `src/domain/index.ts`.

## Run

    npm ci
    npm run dev      # http://localhost:5173
    npm test         # vitest
    npm run build    # tsc + vite build; then `npm run check:tone`
