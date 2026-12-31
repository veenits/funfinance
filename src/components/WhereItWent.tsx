import type { CSSProperties } from 'react'
import { formatMoney } from '../domain'
import type { CategorySpendRow } from '../domain'
import { copy } from '../copy'
import { readStoredCurrency } from '../domain/currency'
import { btnPrimary, btnSecondary, card, heading, muted } from './ui'

/** Item 9: under the calendar, where this month's money went by spend category. */
export function WhereItWent({ rows, isCurrentMonth, onFirstSpend, onAdvancedEntry }: {
  rows: CategorySpendRow[]
  isCurrentMonth: boolean
  onFirstSpend: () => void
  onAdvancedEntry?: () => void
}) {
  const showFirstSpend = rows.length === 0 && isCurrentMonth
  return (
    <section aria-labelledby="where-it-went-title" className={`${card} p-4`}>
      <h2 id="where-it-went-title" className={heading}>{copy.whereItWent.title}</h2>
      {rows.length === 0 ? (
        <p className={`mt-2 text-sm ${muted}`}>{copy.whereItWent.empty}</p>
      ) : (
        <ul className="mt-2">
          {rows.map((r) => (
            <li key={r.category} data-testid="where-row" className="py-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 text-sm text-stone-800 dark:text-stone-200">{r.label}</span>
                <span className="whitespace-nowrap text-sm font-medium tabular-nums text-stone-900 dark:text-stone-100">
                  {formatMoney(r.amountCents, readStoredCurrency())} ({r.sharePercent}%)
                </span>
              </div>
              <div aria-hidden="true" className="pp-bar mt-1 h-1.5" style={{ '--ratio': `${r.sharePercent}%` } as CSSProperties} />
            </li>
          ))}
        </ul>
      )}
      {(showFirstSpend || onAdvancedEntry) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {showFirstSpend && (
            <button type="button" onClick={onFirstSpend} className={btnPrimary}>
              {copy.whereItWent.firstSpend}
            </button>
          )}
          {onAdvancedEntry && (
            <button type="button" onClick={onAdvancedEntry} className={btnSecondary}>
              {copy.form.addTitle}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
