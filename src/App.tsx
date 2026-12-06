import { useEffect, useMemo, useRef, useState } from 'react'
import { addMonths, computeMonth, computeRemainder, dayDetail, monthKeyOf, spendByCategory } from './domain'
import type { IsoDate, TransactionInput } from './domain'
import { copy } from './copy'
import { CalendarGrid } from './components/CalendarGrid'
import { DayDetail } from './components/DayDetail'
import { IncomeCard } from './components/IncomeCard'
import { MonthLeftLine } from './components/MonthLeftLine'
import { MonthNav } from './components/MonthNav'
import { PerDayHeader } from './components/PerDayHeader'
import { QuickAddSheet } from './components/QuickAddSheet'
import { TodayLine } from './components/TodayLine'
import { TransactionForm } from './components/TransactionForm'
import { WhereItWent } from './components/WhereItWent'
import { addTransaction, deleteTransaction, restoreTransaction, updateTransaction } from './lib/repo'
import { rememberLastSpendCategory } from './lib/lastSpendCategory'
import { useMonthTransactions } from './lib/useMonthTransactions'
import { usePrevMonthIncome } from './lib/usePrevMonthIncome'
import { useToday } from './lib/useToday'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export default function App() {
  const today = useToday()
  const [month, setMonth] = useState(() => monthKeyOf(today))
  const [selected, setSelected] = useState<string | null>(null)
  const txs = useMonthTransactions(month)
  const prevIncome = usePrevMonthIncome(month)

  // F4: any write re-runs the live query, which re-runs this memo. No reload step.
  const view = useMemo(() => computeMonth(txs ?? [], month, today, prevIncome ?? 0), [txs, month, today, prevIncome])
  const detail = useMemo(
    () => (selected && selected.startsWith(month) ? dayDetail(txs ?? [], selected, view) : null),
    [txs, selected, month, view],
  )
  // Item 9: the month on screen only; updates with no reload when a transaction changes.
  const whereRows = useMemo(() => spendByCategory(txs ?? []), [txs])

  // A day that stops being elapsed (clock moved back) can't stay selected.
  useEffect(() => {
    if (selected && detail?.state === 'future') setSelected(null)
  }, [selected, detail])

  const [y, m] = month.split('-').map(Number)
  const go = (n: number) => {
    setMonth((mk) => addMonths(mk, n))
    setSelected(null)
  }
  const goToday = () => {
    setMonth(monthKeyOf(today))
    setSelected(null)
  }
  // Item 20: closing the day panel returns focus to that day's button, not wherever the panel's Close button was.
  const closeDetail = (date: string) => {
    setSelected(null)
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)?.focus())
  }
  const add = async (input: TransactionInput) => {
    const result = await addTransaction(input, today)
    // Item 3: the sheet and the main form preselect the last spend category; income never replaces it.
    if (result.ok) rememberLastSpendCategory(result.value.category)
    return result
  }
  // Item 12: bumped by the income card's "Add income" button to focus Advanced entry with Pay preselected.
  const [incomeFocusRequest, setIncomeFocusRequest] = useState(0)
  const [sheet, setSheet] = useState<{ date?: IsoDate } | null>(null)
  const fabRef = useRef<HTMLButtonElement>(null)
  const closeSheet = () => {
    const fromDetail = sheet?.date !== undefined
    setSheet(null)
    if (fromDetail) requestAnimationFrame(() => document.getElementById('add-on-this-day')?.focus())
    else fabRef.current?.focus()
  }

  // Item 10: current month with real income only — hidden by item 6's prompt/estimate states and on other months.
  const remainder = useMemo(
    () =>
      month === monthKeyOf(today)
        ? computeRemainder(view.earnedCents, view.spentCents, view.daysInMonth, Number(today.slice(8, 10)))
        : null,
    [view, month, today],
  )

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-stone-900">{copy.appName}</h1>
            <p className="max-w-md text-sm text-stone-600">{copy.tagline}</p>
          </div>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">{copy.privacy}</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5 pb-16 lg:max-w-[63rem]">
        {txs === undefined ? (
          <p role="status" className="text-sm text-stone-600">{copy.loading}</p>
        ) : (
          <>
            {view.allowanceSource === 'none' ? (
              <IncomeCard onAddIncome={() => setIncomeFocusRequest((n) => n + 1)} />
            ) : (
              <>
                <TodayLine view={view} />
                {remainder && <MonthLeftLine remainder={remainder} />}
                <PerDayHeader view={view} />
              </>
            )}
            <MonthNav
              label={`${MONTHS[m - 1]} ${y}`}
              isCurrentMonth={month === monthKeyOf(today)}
              onPrevious={() => go(-1)}
              onNext={() => go(1)}
              onToday={goToday}
            />
            <div className="grid gap-4 lg:grid-cols-[42rem_18rem] lg:items-start">
              <div className="lg:col-start-1 lg:row-start-1">
                <CalendarGrid view={view} today={today} selected={selected} onSelect={(d) => setSelected((s) => (s === d ? null : d))} />
              </div>
              <div className="lg:col-start-2 lg:row-start-1 lg:row-span-3">
                {detail ? (
                  <DayDetail
                    key={detail.date}
                    detail={detail}
                    today={today}
                    onClose={() => closeDetail(detail.date)}
                    onUpdate={(id, input) => updateTransaction(id, input, today)}
                    onDelete={deleteTransaction}
                    onAddOnThisDay={() => setSheet({ date: detail.date })}
                    onRestore={restoreTransaction}
                  />
                ) : (
                  <p data-testid="select-day-prompt" className="hidden text-sm text-stone-600 lg:block">
                    {copy.detail.selectPrompt}
                  </p>
                )}
              </div>
              <div className="lg:col-start-1 lg:row-start-2">
                <WhereItWent rows={whereRows} />
              </div>
              <div className="lg:col-start-1 lg:row-start-3">
                <section aria-labelledby="add-title" className="rounded-2xl border border-stone-200 bg-white p-4">
                  <h2 id="add-title" className="mb-3 text-base font-semibold text-stone-900">{copy.form.addTitle}</h2>
                  <TransactionForm
                    today={today}
                    onSubmit={add}
                    presetRequest={incomeFocusRequest || undefined}
                    presetCategory="pay"
                  />
                </section>
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-stone-200 px-4 py-6 text-center text-xs text-stone-600">{copy.footer}</footer>

      <button
        ref={fabRef}
        type="button"
        aria-label={copy.quickAdd.open}
        onClick={() => setSheet({})}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-stone-800 text-2xl font-medium text-stone-50 shadow-lg transition hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        +
      </button>
      {sheet && <QuickAddSheet today={today} date={sheet.date} onSubmit={add} onClose={closeSheet} />}
    </div>
  )
}
