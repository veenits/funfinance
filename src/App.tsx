import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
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
import { checkSession, chooseBring, chooseEmpty, getAccountState, logOut, requestCode, subscribeAccount, verifyCode, type AccountState } from './lib/account'
import { ApiError } from './lib/api'
import { db } from './lib/db'
import { readLocalOnly, writeLocalOnly } from './lib/localOnly'
import { CURRENCY_CODES, CURRENCY_NAMES, readStoredCurrency, writeStoredCurrency, type CurrencyCode } from './domain/currency'
import { useTheme } from './lib/useTheme'
import { BringSheet, MenuSheet, SettingsSheet, SignInSheet } from './components/AccountPanels'
import { HomeLanding } from './components/HomeLanding'
import { btnSecondary, card, focusRing, heading, muted } from './components/ui'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Header, main and footer share one column so their edges line up at every width. */
const COLUMN = 'mx-auto max-w-2xl px-4 lg:max-w-[63rem]'

export default function App() {
  const today = useToday()
  const [month, setMonth] = useState(() => monthKeyOf(today))
  const [selected, setSelected] = useState<string | null>(null)
  const [account, setAccount] = useState<AccountState>(() => getAccountState())
  const [accountSheet, setAccountSheet] = useState(false)
  const [settings, setSettings] = useState(false)
  const [menu, setMenu] = useState(false)
  const [theme, setTheme] = useTheme()
  const [currency, setCurrency] = useState<CurrencyCode>(() => readStoredCurrency())
  const [localOnly, setLocalOnly] = useState(() => readLocalOnly())
  const deviceCount = useLiveQuery(() => db.transactions.count(), [])
  useEffect(() => subscribeAccount(setAccount), [])
  useEffect(() => { void checkSession() }, [])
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
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [sheet, setSheet] = useState<{ date?: IsoDate } | null>(null)
  const sheetOpenerRef = useRef<HTMLElement | null>(null)
  const fabRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLButtonElement>(null)
  const openSheet = (date?: IsoDate) => {
    sheetOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSheet({ date })
  }
  const closeSheet = () => {
    const fromDetail = sheet?.date !== undefined
    setSheet(null)
    const opener = sheetOpenerRef.current
    sheetOpenerRef.current = null
    requestAnimationFrame(() => {
      if (opener) opener.focus()
      else if (fromDetail) document.getElementById('add-on-this-day')?.focus()
      else fabRef.current?.focus()
    })
  }

  // Item 10: current month with real income only — hidden by item 6's prompt/estimate states and on other months.
  const remainder = useMemo(
    () =>
      month === monthKeyOf(today)
        ? computeRemainder(view.earnedCents, view.spentCents, view.daysInMonth, Number(today.slice(8, 10)))
        : null,
    [view, month, today],
  )

  // The landing page is a first visit only: never in front of entries already saved on this device.
  if (!localOnly && deviceCount === 0 && (account.status === 'signedOut' || account.status === 'codeSent')) {
    return <><HomeLanding onSignIn={() => setAccountSheet(true)} onUseLocal={() => { writeLocalOnly(); setLocalOnly(true) }} />{accountSheet && <SignInSheet onClose={() => setAccountSheet(false)} />}</>
  }

  return (
    <div className="min-h-screen">
      <header inert={sheet !== null ? true : undefined} className="border-b border-stone-200 bg-white/70 backdrop-blur dark:border-stone-700 dark:bg-stone-900/80">
        <div className={`${COLUMN} flex items-center gap-3 py-3`}>
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-stone-900 text-xl font-semibold text-white dark:bg-stone-100 dark:text-stone-900">+</span>
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-semibold leading-5 tracking-tight text-stone-900 dark:text-stone-100">{copy.appName}</h1>
            <p className="text-xs text-teal-800 dark:text-teal-300">
              {account.status === 'signedIn' ? copy.status.signedIn : copy.status.signedOut}
            </p>
          </div>
          {/* On narrow screens the address lives in the menu. */}
          {account.status === 'signedIn' && <p className={`hidden max-w-64 truncate text-xs sm:block ${muted}`}>{account.email}</p>}
          <button
            ref={menuRef}
            type="button"
            aria-label={copy.menu.open}
            aria-expanded={menu}
            onClick={() => setMenu(true)}
            className={`shrink-0 bg-white dark:bg-stone-800 ${btnSecondary}`}
          >
            {copy.menu.open}
          </button>
        </div>
      </header>

      {/* While the day sheet is open on a narrow screen, extra bottom space lets the calendar scroll above it. */}
      <main inert={sheet !== null ? true : undefined} className={`${COLUMN} pt-4 lg:pb-16 lg:pt-6 ${detail ? 'pb-[70dvh]' : 'pb-8'}`}>
        {txs === undefined ? (
          <p role="status" className={`text-sm ${muted}`}>{copy.loading}</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
            {/* Summary and day detail: above the calendar on narrow screens, beside it on desktop. */}
            <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-1">
              {view.allowanceSource === 'none' ? (
                <>
                  <IncomeCard onAddIncome={() => {
                    setAdvancedOpen(true)
                    setIncomeFocusRequest((n) => n + 1)
                  }} />
                  <p className={`px-1 text-center text-sm lg:text-left ${muted}`}>{copy.tagline}</p>
                </>
              ) : (
                <div className={card}>
                  <TodayLine view={view} />
                  {remainder && <MonthLeftLine remainder={remainder} />}
                  <PerDayHeader view={view} />
                </div>
              )}
              {detail ? (
                <DayDetail
                  key={detail.date}
                  detail={detail}
                  today={today}
                  onClose={() => closeDetail(detail.date)}
                  onUpdate={(id, input) => updateTransaction(id, input, today)}
                  onDelete={deleteTransaction}
                  onAddOnThisDay={() => openSheet(detail.date)}
                  onRestore={restoreTransaction}
                />
              ) : (
                <p data-testid="select-day-prompt" className={`hidden rounded-2xl border border-dashed border-stone-300 p-4 text-center text-sm lg:block dark:border-stone-600 ${muted}`}>
                  {copy.detail.selectPrompt}
                </p>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-1">
              <div className="space-y-3 lg:rounded-2xl lg:border lg:border-stone-200 lg:bg-white lg:p-4 lg:dark:border-stone-700 lg:dark:bg-stone-800">
                <MonthNav
                  label={`${MONTHS[m - 1]} ${y}`}
                  isCurrentMonth={month === monthKeyOf(today)}
                  onPrevious={() => go(-1)}
                  onNext={() => go(1)}
                  onToday={goToday}
                />
                <CalendarGrid view={view} today={today} selected={selected} onSelect={(d) => setSelected((s) => (s === d ? null : d))} />
              </div>
              <WhereItWent
                rows={whereRows}
                isCurrentMonth={month === monthKeyOf(today)}
                onFirstSpend={() => openSheet()}
                onAdvancedEntry={() => {
                  setAdvancedOpen(true)
                  requestAnimationFrame(() => document.getElementById('advanced-entry')?.scrollIntoView({ block: 'start' }))
                }}
              />
              {advancedOpen && (
                <section id="advanced-entry" aria-labelledby="advanced-entry-title" className={`${card} p-4`}>
                  <h2 id="advanced-entry-title" className={`mb-3 ${heading}`}>{copy.form.advancedTitle}</h2>
                  <TransactionForm
                    today={today}
                    onSubmit={add}
                    presetRequest={incomeFocusRequest || undefined}
                    presetCategory="pay"
                  />
                </section>
              )}
            </div>
          </div>
        )}
      </main>

      {/* The bottom padding keeps the floating button clear of the last line of the page. */}
      <footer inert={sheet !== null ? true : undefined} className={`border-t border-stone-200 px-4 pb-24 pt-6 text-center text-xs lg:pb-6 dark:border-stone-700 ${muted}`}>{copy.footer}</footer>
      {/* On desktop the button lines up with the content column and says what it does. */}
      <button
        ref={fabRef}
        type="button"
        aria-label={copy.quickAdd.open}
        onClick={() => openSheet()}
        className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-20 flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-stone-800 text-stone-50 shadow-lg transition hover:bg-stone-700 lg:bottom-6 lg:right-[calc((100vw-63rem)/2+1rem)] lg:px-6 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white ${focusRing} ${detail ? 'max-lg:invisible' : ''}`}
      >
        <span aria-hidden="true" className="text-2xl font-medium leading-none">+</span>
        <span className="hidden text-sm font-semibold lg:inline">{copy.quickAdd.open}</span>
      </button>
      {sheet && <QuickAddSheet today={today} date={sheet.date} onSubmit={add} onClose={closeSheet} />}
      {menu && (
        <MenuSheet
          accountRow={account.status === 'signedIn' ? 'in' : account.status === 'checking' ? 'pending' : 'out'}
          email={account.status === 'signedIn' ? account.email : ''}
          onClose={() => { setMenu(false); requestAnimationFrame(() => menuRef.current?.focus()) }}
          onSettings={() => { setMenu(false); setSettings(true) }}
          onSignIn={() => { setMenu(false); setAccountSheet(true) }}
          onLogOut={() => { void logOut(); setMenu(false); requestAnimationFrame(() => menuRef.current?.focus()) }}
        />
      )}
      {accountSheet && <SignInSheet onClose={() => { setAccountSheet(false); requestAnimationFrame(() => menuRef.current?.focus()) }} />}
      {account.status === 'signedIn' && account.choiceNeeded && <BringSheet />}
      {settings && (
        <SettingsSheet
          theme={theme}
          currency={currency}
          onTheme={setTheme}
          onCurrency={(next) => { writeStoredCurrency(next); setCurrency(next) }}
          onClose={() => { setSettings(false); requestAnimationFrame(() => menuRef.current?.focus()) }}
        />
      )}
    </div>
  )
}
