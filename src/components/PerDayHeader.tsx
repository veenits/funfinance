import { formatMoney, formatSigned, spokenSigned } from '../domain'
import type { MonthView } from '../domain'
import { copy } from '../copy'
import { readStoredCurrency } from '../domain/currency'

const TEXT = { green: 'text-emerald-800', red: 'text-rose-800', neutral: 'text-stone-700' } as const

export function PerDayHeader({ view }: { view: MonthView }) {
  const currency = readStoredCurrency()
  const { header } = view
  const item = 'rounded-2xl border border-stone-200 bg-white px-3 py-3 text-center sm:px-4 dark:border-stone-700 dark:bg-stone-900'
  const label = 'text-xs font-medium text-stone-600'
  return (
    <dl className="grid grid-cols-3 gap-2" data-testid="per-day-header">
      <div className={item}>
        <dt className={label}>{copy.header.earned}</dt>
        <dd className="mt-1 text-lg font-semibold text-stone-900 sm:text-xl" data-testid="earned-per-day">
          {formatMoney(header.earnedPerDay, currency)}
        </dd>
        {view.allowanceSource === 'estimate' && (
          <dd className="mt-1">
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800">{copy.header.estimate}</span>
          </dd>
        )}
      </div>
      <div className={item}>
        <dt className={label}>{copy.header.spent}</dt>
        <dd className="mt-1 text-lg font-semibold text-stone-900 sm:text-xl" data-testid="spent-per-day">
          {formatMoney(header.spentPerDay, currency)}
        </dd>
      </div>
      <div className={item}>
        <dt className={label}>{copy.header.net}</dt>
        <dd
          className={`mt-1 text-lg font-semibold sm:text-xl ${TEXT[header.netState]}`}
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
