import { formatMoney, formatSigned, spokenSigned } from '../domain'
import type { MonthView } from '../domain'
import { copy } from '../copy'
import { readStoredCurrency } from '../domain/currency'
import { amountText, muted } from './ui'

export function PerDayHeader({ view }: { view: MonthView }) {
  const currency = readStoredCurrency()
  const { header } = view
  const item = 'min-w-0 px-1 text-center'
  const label = `text-xs font-medium ${muted}`
  const value = 'mt-0.5 break-words text-sm font-semibold tabular-nums'
  return (
    <dl className="grid grid-cols-3 divide-x divide-stone-200 py-3 dark:divide-stone-700" data-testid="per-day-header">
      <div className={item}>
        <dt className={label}>{copy.header.earned}</dt>
        <dd className={`${value} text-stone-900 dark:text-stone-100`} data-testid="earned-per-day">
          {formatMoney(header.earnedPerDay, currency)}
        </dd>
        {view.allowanceSource === 'estimate' && (
          <dd className="mt-1">
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 dark:bg-teal-950 dark:text-teal-200">{copy.header.estimate}</span>
          </dd>
        )}
      </div>
      <div className={item}>
        <dt className={label}>{copy.header.spent}</dt>
        <dd className={`${value} text-stone-900 dark:text-stone-100`} data-testid="spent-per-day">
          {formatMoney(header.spentPerDay, currency)}
        </dd>
      </div>
      <div className={item}>
        <dt className={label}>{copy.header.net}</dt>
        <dd
          className={`${value} ${amountText[header.netState]}`}
          data-testid="net-per-day"
          data-state={header.netState}
          aria-label={spokenSigned(header.netPerDay, currency)}
        >
          {formatSigned(header.netPerDay, { currency })}
        </dd>
      </div>
    </dl>
  )
}
