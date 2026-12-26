import { formatMoney } from '../domain'
import type { CategorySpendRow } from '../domain'
import { copy } from '../copy'
import { readStoredCurrency } from '../domain/currency'

/** Item 9: under the calendar, where this month's money went by spend category. */
export function WhereItWent({ rows, isCurrentMonth, onFirstSpend, onAdvancedEntry }: {
  rows: CategorySpendRow[]
  isCurrentMonth: boolean
  onFirstSpend: () => void
  onAdvancedEntry?: () => void
}) {
  return (
    <section aria-labelledby="where-it-went-title" className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-900">
      <h2 id="where-it-went-title" className="text-base font-semibold text-stone-900">{copy.whereItWent.title}</h2>
      {rows.length === 0 ? (
        <>
          <p className="mt-2 text-sm text-stone-600">{copy.whereItWent.empty}</p>
          {isCurrentMonth && (
            <button
              type="button"
              onClick={onFirstSpend}
              className="mt-3 min-h-11 rounded-full bg-stone-800 px-4 py-2 text-sm font-medium text-stone-50 hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {copy.whereItWent.firstSpend}
            </button>
          )}
        </>
      ) : (
        <ul className="mt-2 divide-y divide-stone-100">
          {rows.map((r) => (
            <li key={r.category} data-testid="where-row" className="flex items-baseline justify-between gap-3 py-1.5">
              <span className="text-sm text-stone-800">{r.label}</span>
              <span className="tabular-nums text-sm font-medium text-stone-900">
                {formatMoney(r.amountCents, readStoredCurrency())} ({r.sharePercent}%)
              </span>
            </li>
          ))}
        </ul>
      )}
      {onAdvancedEntry && (
        <button
          type="button"
          onClick={onAdvancedEntry}
          className="mt-3 min-h-11 rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          {copy.form.addTitle}
        </button>
      )}
    </section>
  )
}
